
const db = require('../utils/sequelizeDB');
const { sendErrorResp, sendSuccessResp } = require('../utils/response');
const { Expense, AuthCheck } = require('../models/relation_models/relation');

const recalculateTotalExpense = async ( userId, transaction ) => {

    const user = await AuthCheck.findByPk(userId, {
        transaction
    });

    if (!user) {
        throw new Error('User not found while updating total expense');
    }

    const usersExpense = await Expense.sum('expense', {
        where: { userId },
        transaction
    });

    await user.update(
       {
           totalExpense: usersExpense || 0
       },
       {
           transaction
       }
    );

    return usersExpense || 0;
}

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

    let transaction;

    try {
        transaction = await db.transaction();

        const totalExpense = await recalculateTotalExpense(
            userId,
            transaction
        );

        await transaction.commit();

        return sendSuccessResp(
            res,
            200,
            'User total expense updated successfully',
            { totalExpense }
        );

    } catch(error) {
        if(transaction && !transaction.finished) {
        await transaction.rollback();
        }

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

    let transaction;

    try {
        transaction = await db.transaction();

        const user = await AuthCheck.findByPk(userId, { transaction });

        if(!user) {
            await transaction.rollback();
            return sendErrorResp(res, 404, 'User not found!');
        }

        const [updatedRows] = await Expense.update({
            expense, expense_disc, category
        },
        {
            where: {
                expenseId,
                userId
            },
        transaction
        });

        if (updatedRows === 0) {
            await transaction.rollback();
            return sendErrorResp(
                res, 404, 'Expense not found!'
            );
        }

        const totalExpense =  await recalculateTotalExpense(userId, transaction);

        await transaction.commit();

        return sendSuccessResp(
        res,
            200,
        'Expense updated successfully!',
            { totalExpense }
        );

    } catch(error) {
    if(transaction && !transaction.finished) {
            await transaction.rollback();
        }

        return sendErrorResp(res, 500, error.message);
    }
}

const postExpenses =async ({ expense, expense_disc, category, userId }, res) => {

    let transaction;

    try {
        transaction = await db.transaction();

        const user = await AuthCheck.findByPk(userId, { transaction });

        if(!user) {
            await transaction.rollback();
            return sendErrorResp(res, 404, 'User not found!');
        }

        const newExpense = await Expense.create({
            userId,
            expense,
            expense_disc,
            category,
        }, { transaction });

        const totalExpense = await recalculateTotalExpense(
        userId,
            transaction
        );

        await transaction.commit();

        return sendSuccessResp(
           res,
           201,
           'New expense added!',
           {
               expense:  newExpense,
               totalExpense
            }
        );

    } catch(error) {
       if(transaction && !transaction.finished) {
        await transaction.rollback();
       }

       return sendErrorResp(res, 500, error.message);
    }
}

const deleteExpense =async ({ expenseId, userId }, res) => {

    let transaction;

    try {
        transaction = await db.transaction();

        const user = await AuthCheck.findByPk(userId, { transaction });

        if(!user) {
            await transaction.rollback();
            return sendErrorResp(res, 404, 'User not found!');
        }

        const expense = await Expense.findOne({
            where: {
                expenseId,
                userId
            },
            transaction
        });

        if(!expense) {
            await transaction.rollback();
            return sendErrorResp(res, 404, 'Expense not found!');
        }

        await expense.destroy({ transaction });

        const totalExpense = await recalculateTotalExpense(
        userId,
            transaction
        );

        await transaction.commit();

        return sendSuccessResp(
           res,
           200,
           'Expense deleted successfully!',
           { totalExpense }
        );

    } catch(error) {
        if(transaction && !transaction.finished) {
           await transaction.rollback();
        }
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
