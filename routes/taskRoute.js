const express = require('express');
const router = express.Router();
const db = require('../utils/sequelizeDB');
const authenticate = require('../controllers/authentication/authenticate');
const { TaskError, eligible, parseSource, valid } = require('../services/taskPolicy');
const { write, detail, list, history } = require('../services/taskService');
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const respond = (res,data,status=200) => {
  const serverNow = data.asOf || new Date();
  delete data.asOf;
  res.status(status).json({data,serverNow});
};

router.use((req,res,next) => {
  res.set('Cache-Control','no-store');
  if (req.method==='POST' && req.headers.origin !== process.env.APP_ORIGIN &&
      (req.cookies.token || req.cookies.refreshToken || req.headers.origin || !req.headers.authorization)) {
    throw new TaskError(403,'ACTION_FORBIDDEN','Use the application origin.');
  }
  next();
});
router.use(authenticate,express.json({limit:'16kb'}));
router.param('id',(req,res,next,id) => {
  if (!uuid.test(id)) throw new TaskError(400,'BAD_REQUEST','Invalid task ID.');
  next();
});
router.get('/eligible',async (req,res) => {
  valid(typeof req.query.messageId === 'string' && /^[1-9]\d*$/.test(req.query.messageId));
  const source = parseSource({...req.query,messageId:Number(req.query.messageId)});
  respond(res,await db.transaction(tx=>eligible(source,req.user.userId,tx)));
});
router.get('/',async (req,res) => respond(res,await list(req.user.userId,req.query)));
router.get('/:id',async (req,res) => respond(res,await detail(req.user.userId,req.params.id)));
router.get('/:id/events',async (req,res) => respond(res,await history(req.user.userId,req.params.id,req.query)));
router.post(['/','/:id/actions'],async (req,res) => {
  const key = req.get('Idempotency-Key');
  if (!uuid.test(key)) throw new TaskError(400,'BAD_REQUEST','Provide a UUID request key.');
  respond(res,await write(req.user.userId,key.toLowerCase(),req.params.id,req.body),201);
});
router.use((error,req,res,next) => {
  if (res.headersSent) return next(error);
  const safe = error instanceof TaskError ? error :
    error.status >= 400 && error.status < 500 ? new TaskError(400,'BAD_REQUEST','Invalid request.') :
      new TaskError(500,'INTERNAL','Unable to load or save work. Please retry.');
  if (safe.status===500) console.error('Task error',error.name,error.original?.code);
  res.status(safe.status).json({error:{code:safe.code,message:safe.message,retryAt:safe.retryAt},serverNow:new Date()});
});
module.exports = router;
