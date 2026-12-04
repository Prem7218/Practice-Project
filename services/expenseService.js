
const db = require('../utils/sequelizeDB');
const { sendErrorResp, sendSuccessResp } = require('../utils/response');
const { Expense, AuthCheck } = require('../models/relation_models/relation');

const getAllExpense =async ({ userId }, res) => {

    try {
        const user = await AuthCheck.findByPk(userId, {
            attributes: ['premium_user'],
            include: [{
                model: Expense,
                as: 'expenses',
                attributes: ['expenseId', 'expense', 'expense_disc', 'category']
            }]
        });

        if (!user) {
            return sendErrorResp(res, 404, 'User not found!');
        }

        return sendSuccessResp(
            res, 
            200, 
            'User expenses fetched successfully!',
            {
                premium_user: user.premium_user,
                expenses: user.expenses
            }
        );

    } catch(error) {
        return sendErrorResp(res, 500, error.message);
    }
}

const updateUsersTotalExpense =async ({ userId }, res) => {

    let transactions;

    try {
        transactions = await db.transaction();

        const usersExpense = await Expense.sum('expense', {
            where: {
                userId
            }
        }, {transactions});

        const [updatedRows] = await AuthCheck.update({
            totalExpense: usersExpense || 0
        }, {
            where: {
                userId
            }
        }, {transactions});

        if(!updatedRows) {
            await transactions.rollback();
            return sendErrorResp(res, 404, 'User not found');
        }

        await transactions.commit();
        return sendSuccessResp(
            res,
            200,
            'User total expense updated successfully',
            {
                totalExpense: usersExpense || 0
            }
        );

    } catch(error) {
        await transactions.rollback();
        return sendErrorResp(res, 500, error.message);
    }
}

const getExpenseById =async ({ expenseId, userId }, res) => {

    try {
        const user = await AuthCheck.findByPk(userId);

        if(!user) {
            return sendErrorResp(res, 404, 'User not found!');
        }

        const expense = await Expense.findOne({
            where: {
                expenseId,
                userId
            }
        });

        if(!expense) {
            return sendErrorResp(res, 404, 'Expense not found!');
        }

        return sendSuccessResp(res, 200, 'Expense found', expense);

    } catch(error) {
        return sendErrorResp(res, 500, error.message);
    }
}

const getUpdateById = async ({ expenseId, userId, expense, expense_disc, category }, res) => {

    let transactions;

    try {
        transactions = await db.transaction();

        const user = await AuthCheck.findByPk(userId, {transactions});

        if(!user) {
            await transactions.rollback();
            return sendErrorResp(res, 404, 'User not found!');
        }

        const [updatedRows] = await Expense.update({
            expense, expense_disc, category
        }, {
            where: {
                expenseId,
                userId
            }
        }, {transactions});

        if (updatedRows === 0) {
            await transactions.rollback();
            return sendErrorResp(
                res, 404, 'Expense not found!'
            );
        }

        await updateUsersTotalExpense({ userId }, res);

        await transactions.commit();
        return sendSuccessResp(res, 200, 'Expense updated successfully!');        

    } catch(error) {
        await transactions.rollback();
        return sendErrorResp(res, 500, error.message);
    }
}

const postExpenses =async ({ expense, expense_disc, category, userId }, res) => {

    let transactions;

    try {
        transactions = await db.transaction();

        const user = await AuthCheck.findByPk(userId, {transactions});

        if(!user) {
            await transactions.rollback();
            return sendErrorResp(res, 404, 'User not found!');
        }

        const newExpense = await Expense.create({
            userId,
            expense,
            expense_disc,
            category,
        }, {transactions});

        await updateUsersTotalExpense({ userId }, res);

        await transactions.commit();
        return sendSuccessResp(res, 201, 'New expense added!', newExpense);

    } catch(error) {
        await transactions.rollback();
        return sendErrorResp(res, 500, error.message);
    }
}

const deleteExpense =async ({ expenseId, userId }, res) => {

    let transactions;

    try {
        transactions = await db.transaction();
        const user = await AuthCheck.findByPk(userId, {transactions});

        if(!user) {
            await transactions.rollback();
            return sendErrorResp(res, 404, 'User not found!');
        }

        const expense = await Expense.findOne({
            where: {
                expenseId,
                userId
            }
        }, {transactions});

        if(!expense) {
            await transactions.rollback();
            return sendErrorResp(res, 404, 'Expense not found!');
        }

        await expense.destroy();
        await updateUsersTotalExpense({ userId }, res);

        await transactions.commit();
        return sendSuccessResp(res, 200, 'Expense deleted successfully!');

    } catch(error) {
        await transactions.rollback();
        return sendErrorResp(res, 500, error.message);
    }
}

module.exports = {
    getAllExpense,
    postExpenses,
    deleteExpense,
    getExpenseById,
    getUpdateById,
    updateUsersTotalExpense
}