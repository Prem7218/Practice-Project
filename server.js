const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

app.use(cors());
app.use(express.json());

let messages = [];
// let clients = [];

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

app.get('/messages', (req, res) => {
    // const timeout = setTimeout(() => res.json([]), 20000);
    
    clients.push({ res, timeout });
});

app.post('/messages', (req, res) => {
    
    const { text } = req.body;
    const message = { text, timestamp: Date.now() };
    
    messages.push(message);

    // clients.forEach(({ res, timeout }) => {
    //     clearTimeout(timeout);
    //     res.json([message]);
    // });

    // clients = [];
    res.sendStatus(200);
});


app.listen(
    3001, 
    () => console.log('Polling server running on port 3001'
));
