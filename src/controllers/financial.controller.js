import FinancialModel from "../models/financial.model.js";
import UserModel from "../models/user.model.js"

const isValidId = (id) => {
    const expenseId = String(id);
    if (!/^[1-9]\d*$/.test(expenseId)) {
        return false;
    }
    return BigInt(id) <= 18446744073709551615n;
};

export const getFinancialData = async (req, res) => {
    try {
        // Kiểm tra người dùng có tồn tại
        const user_id = parseInt(req.user.id);
        const profile = await UserModel.getProfile(user_id);
        if (!profile) {
            return res.status(404).json({
                status: "false",
                message: 'Người dùng không tồn tại'
            });
        }
        const total_income = await FinancialModel.getTotalIncome(user_id);
        const total_expense = await FinancialModel.getTotalExpense(user_id);
        const debt_active = await FinancialModel.countDebtActive(user_id);
        const total_remaining_amount = await FinancialModel.getTotalDebtRemainingAmount(user_id);
        const total_saving = await FinancialModel.getTotalSaving(user_id);
        const count_saving = await FinancialModel.countSaving(user_id);
        const total_asset = await FinancialModel.getTotalAsset(user_id);
        const count_asset_type = await FinancialModel.countAssetType(user_id);

        let saving_rate = null;
        if(total_income !== 0)
        {
            saving_rate = (total_income - total_expense) / total_income * 100;
        }
        
        return res.status(200).json({
            status: "success",
            message: 'Lấy thống kê dữ liệu tài chính thành công',
            data: {
                net_cash_flow: Number(total_income) - Number(total_expense),
                total_income: Number(total_income),
                total_expense: Number(total_expense),
                saving_rate: saving_rate !== null ? Number(saving_rate.toFixed(2)) : null,
                debt_active: Number(debt_active),
                total_remaining_amount: Number(total_remaining_amount),
                total_saving: Number(total_saving),
                saving: Number(count_saving),
                total_asset: Number(total_asset),
                asset: Number(count_asset_type)
            }
        });
    } catch (error) {
        console.log(error.message);
        return res.status(500).json({ status: "false", message: "Có lỗi ở phía máy chủ" });
    }
}