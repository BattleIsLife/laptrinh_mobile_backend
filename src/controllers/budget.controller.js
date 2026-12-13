import BudgetModel from "../models/budget.model.js";
import UserModel from "../models/user.model.js"
import ExpenseCategories from "../models/expense_category.model.js"

const isValidId = (id) => {
    const userId = String(id);
    if (!/^[1-9]\d*$/.test(userId)) {
        return false;
    }
    return BigInt(id) <= 18446744073709551615n;
};
function amountValidator(amount) {
    if (!amount) {
        return { is_valid: false, message: "Số tiền cho ngân sách không được để trống" }
    }
    if (typeof amount !== 'string') {
        return { is_valid: false, message: 'Số tiền phải là một chuỗi ký tự số' };
    }

    if (!/^[1-9]\d{0,12}$/.test(amount)) {
        /* Giải thích regex:
            /^, $/: ký hiệu bắt đầu, kết thúc chuỗi regex
            ([1-9]\d{0,12}): Phần số nguyên, bắt đầu từ từ 1 đến 9; các giá trị phía sau từ 0 đến 9, tối thiểu 0 và tối đa 12
        */
        return { is_valid: false, message: "Số tiền không được âm, giá trị tối thiểu là 1 và chứa tối đa 13 chữ số, không được chứa phần thập phân" };
    }
    return { is_valid: true, valid_amount: amount }
}
const now = new Date();
function getRemainingDaysInMonth(month = now.getMonth() + 1, year = now.getFullYear()) {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1; // 1 - 12
    const currentDay = now.getDate();

    // Tổng số ngày của tháng truyền vào (day = 0 sẽ lấy ngày cuối của tháng trước đó)
    const totalDaysInMonth = new Date(year, month, 0).getDate();

    // Nếu đúng tháng và năm hiện tại -> số ngày còn lại trong tháng
    if (year == currentYear && month == currentMonth) {
        return totalDaysInMonth - currentDay;
    }

    // Nếu là tháng/năm trong quá khứ hoặc tương lai -> trả về 0
    return 0;
}

// cắt 1 phần tử finalBudgetData
async function miniBudgetData(user_id, budget) {
    budget.budget_amount = Number(budget.budget_amount);
    const spend_amount = await BudgetModel.getTotalSpendAmountByCategory(user_id, budget.category_id, budget.month, budget.year);
    budget.spend_amount = Number(spend_amount);
    const remaining_amount = budget.budget_amount - budget.spend_amount;
    budget.remaining_amount = remaining_amount;
    const usage_percentage = Number(((budget.spend_amount / budget.budget_amount) * 100).toFixed(2));
    budget.usage_percentage = usage_percentage;
    const transaction_count = await BudgetModel.countExpenseByCategory(user_id, budget.category_id, budget.month, budget.year);
    budget.transaction_count = transaction_count;
    if (usage_percentage > 100) { budget.status = "Vượt ngân sách"; }
    else if (usage_percentage >= 80 && usage_percentage <= 100) { budget.status = "Cảnh báo"; }
    else { budget.status = "An toàn"; }
    const remaining_day = getRemainingDaysInMonth(budget.month, budget.year);
    if (remaining_day != 0) {
        if (budget.remaining_amount <= 0) { budget.daily_safe_allowance = 0; }
        else { budget.daily_safe_allowance = Number((remaining_amount / remaining_day).toFixed(2)); }
    } else { budget.daily_safe_allowance = null; }
    return budget;
    // console.log(budget)
}
async function finalBudgetData(user_id, budget_data, month, year) { // một hàm thêm các chỉ số thống kê dựa trên dữ liệu ngân sách gốc
    let total_budget = 0;
    let total_spent = 0;
    let total_remaining = 0;
    let total_usage_percentage = 0;
    let budget_count = 0;
    let normal_count = 0;
    let warning_count = 0;
    let exceeded_count = 0;

    for (const budget of budget_data) {
        budget_count++;
        budget.budget_amount = Number(budget.budget_amount);
        total_budget += budget.budget_amount;
        // Tổng số tiền đã tiêu cho danh mục chi tiêu đó
        const spend_amount = await BudgetModel.getTotalSpendAmountByCategory(user_id, budget.category_id, month, year);
        budget.spend_amount = Number(spend_amount);
        total_spent += budget.spend_amount;
        // Tổng số tiền còn lại của ngân sách
        const remaining_amount = budget.budget_amount - budget.spend_amount;
        budget.remaining_amount = remaining_amount;
        // Mức sử dụng ngân sách
        const usage_percentage = Number(((budget.spend_amount / budget.budget_amount) * 100).toFixed(2));
        budget.usage_percentage = usage_percentage;
        // Số giao dịch ứng với loại chi tiêu
        const transaction_count = await BudgetModel.countExpenseByCategory(user_id, budget.category_id, month, year);
        budget.transaction_count = transaction_count;
        // Phân loại trạng thái ngân sách theo mức sử dụng
        if (usage_percentage > 100) {
            budget.status = "Vượt ngân sách";
            exceeded_count++;
        } else if (usage_percentage >= 80 && usage_percentage <= 100) {
            budget.status = "Cảnh báo";
            warning_count++;
        } else {
            budget.status = "An toàn";
            normal_count++;
        }
        // Tính toán số tiền có thể tiêu an toàn hàng ngày cho đến khi hết tháng
        const remaining_day = getRemainingDaysInMonth(month, year);
        if (remaining_day != 0) {
            if (budget.remaining_amount <= 0) {
                budget.daily_safe_allowance = 0; // nếu đã hết ngân sách thì bằng 0
            } else {
                budget.daily_safe_allowance = Number((remaining_amount / remaining_day).toFixed(2));
            }
        } else {
            budget.daily_safe_allowance = null; // ngân sách trong quá khứ hoặc tương lai
        }
    }
    total_remaining = total_budget - total_spent;
    if (total_budget > 0) {
        total_usage_percentage = Number(((total_spent / total_budget) * 100).toFixed(2))
    }
    // Kết quả thống kê tổng quan
    return {
        total_budget: total_budget,
        total_spent: total_spent,
        total_remaining: total_remaining,
        usage_percentage: total_usage_percentage,
        budget_count: budget_count,
        normal_count: normal_count,
        warning_count: warning_count,
        exceeded_count: exceeded_count
    }
}

export const getBudget = async (req, res) => {
    try {
        const user_id = parseInt(req.user.id);
        const profile = await UserModel.getProfile(user_id);
        if (!profile) {
            return res.status(404).json({
                status: "false",
                message: 'Người dùng không tồn tại'
            });
        }
        const id = parseInt(req.params.id);
        if (!isValidId(id)) {
            return res.status(400).send({
                status: "false",
                message: "Mã ngân sách không hợp lệ"
            });
        }
        const budget_data = await BudgetModel.getBudget(id, user_id);
        if (!budget_data) {
            return res.status(404).send({
                status: "false",
                message: "Không tìm thấy ngân sách"
            });
        }
        // Tìm thấy ngân sách
        return res.status(200).send({
            status: "success",
            message: "Lấy thông tin ngân sách thành công",
            data: await miniBudgetData(user_id, budget_data)
        });
    } catch (error) {
        console.log(error.message);
        return res.status(500).json({ status: "false", message: "Có lỗi ở phía máy chủ" });
    }
}

export const getBudgets = async (req, res) => {
    try {
        const user_id = parseInt(req.user.id);
        const profile = await UserModel.getProfile(user_id);
        if (!profile) {
            return res.status(404).json({
                status: "false",
                message: 'Người dùng không tồn tại'
            });
        }
        const { month, year } = req.query;

        const budget_data = await BudgetModel.getAllBudgets(user_id, month, year);
        const total_items = budget_data.length;
        const summary = await finalBudgetData(user_id, budget_data, month, year);
        // Tìm thấy ngân sách
        return res.status(200).send({
            status: "success",
            message: "Lấy thông tin ngân sách thành công",
            period: {
                month: month ?? now.getMonth() + 1,
                year: year ?? now.getFullYear(),
                days_remaining: getRemainingDaysInMonth(month, year)
            },
            summary: summary,
            data: budget_data,
            total_items: total_items
        });
    } catch (error) {
        console.log(error.message);
        return res.status(500).json({ status: "false", message: "Có lỗi ở phía máy chủ" });
    }
}


export const addBudget = async (req, res) => {
    try {
        const user_id = parseInt(req.user.id);
        const profile = await UserModel.getProfile(user_id);
        if (!profile) {
            return res.status(404).json({
                status: "false",
                message: 'Người dùng không tồn tại'
            });
        }
        const { category, amount, month, year } = req.body;
        const errors = {}
        const valid_data = {}
        valid_data.user_id = user_id; // gán mã người dùng cần thêm
        let category_name = ""
        if (!category) {
            errors.category = "Bạn chưa chọn danh mục chi tiêu cho ngân sách";
        } else {
            const category_info = await ExpenseCategories.getExpenseCaterogy(category);
            category_name = category_info.name;
            if (!category_info) {
                errors.category = "Không tìm thấy danh mục chi tiêu tương ứng";
            } else {
                valid_data.category_id = category_info.id;
            }
        }
        const amount_validator = amountValidator(amount);
        if (amount_validator.is_valid == false) {
            errors.amount = amount_validator.message;
        } else {
            valid_data.amount = amount_validator.valid_amount;
        }
        if (!month) {
            errors.month = "Bạn chưa chọn tháng cho ngân sách";
        } else {
            if (month >= 1 && month <= 12 && Number.isInteger(month)) {
                valid_data.month = month;
            } else {
                errors.month = "Tháng không hợp lệ (là số tự nhiên và có giá trị từ 1-12)";
            }
        }
        if (!year) {
            errors.year = "Bạn chưa chọn năm cho ngân sách";
        } else {
            if (year > 1900 && Number.isInteger(year)) {
                valid_data.year = year;
            } else {
                errors.year = "Năm không hợp lệ (là số tự nhiên và phải lớn hơn 1900)";
            }
        }
        if (Object.keys(errors).length !== 0) {
            return res.status(400).send({ status: "false", message: "Dữ liệu đầu vào không hợp lệ", errors: errors })
        }
        const isBudgetExist = await BudgetModel.checkDuplicateBudget(user_id, category, month, year);
        if (isBudgetExist.length != 0) {
            return res.status(409).json({
                status: "false",
                message: `Bạn đã tạo ngân sách cho danh mục '${category_name}' trong tháng ${month}/${year}`
            });
        }
        const insertedId = await BudgetModel.addBudget(valid_data);
        if (insertedId) {
            return res.status(200).send({
                status: "success",
                message: `Tạo ngân sách chi tiêu cho danh mục '${category_name}' thành công`
            });
        }

    } catch (error) {
        console.log(error.message);
        return res.status(500).json({ status: "false", message: "Có lỗi ở phía máy chủ" });
    }
}

export const updateBudget = async (req, res) => {
    try {
        const user_id = parseInt(req.user.id);
        const profile = await UserModel.getProfile(user_id);
        if (!profile) {
            return res.status(404).json({
                status: "false",
                message: 'Người dùng không tồn tại'
            });
        }
        const id = parseInt(req.params.id);
        if (!isValidId(id)) {
            return res.status(400).send({
                status: "false",
                message: "Mã ngân sách không hợp lệ"
            });
        }
        // Không tìm thấy giao dịch
        const budget_data = await BudgetModel.getBudget(id, user_id);
        if (!budget_data) {
            return res.status(404).send({
                status: "false",
                message: "Không tìm thấy ngân sách để cập nhật"
            });
        }
        const { category, amount, month, year } = req.body;
        const errors = {}
        const valid_data = {}
        let category_name = ""
        if (!category) {
            errors.category = "Bạn chưa chọn danh mục chi tiêu cho ngân sách";
        } else {
            const category_info = await ExpenseCategories.getExpenseCaterogy(category);
            category_name = category_info.name;
            if (!category_info) {
                errors.category = "Không tìm thấy danh mục chi tiêu tương ứng";
            } else {
                valid_data.category_id = category_info.id;
            }
        }
        const amount_validator = amountValidator(amount);
        if (amount_validator.is_valid == false) {
            errors.amount = amount_validator.message;
        } else {
            valid_data.amount = amount_validator.valid_amount;
        }
        if (!month) {
            errors.month = "Bạn chưa chọn tháng cho ngân sách";
        } else {
            if (month >= 1 && month <= 12 && Number.isInteger(month)) {
                valid_data.month = month;
            } else {
                errors.month = "Tháng không hợp lệ (là số tự nhiên và có giá trị từ 1-12)";
            }
        }
        if (!year) {
            errors.year = "Bạn chưa chọn năm cho ngân sách";
        } else {
            if (year > 1900 && Number.isInteger(year)) {
                valid_data.year = year;
            } else {
                errors.year = "Năm không hợp lệ (là số tự nhiên và phải lớn hơn 1900)";
            }
        }
        if (Object.keys(errors).length !== 0) {
            return res.status(400).send({ status: "false", message: "Dữ liệu đầu vào không hợp lệ", errors: errors })
        }
        const isBudgetExist = await BudgetModel.checkDuplicateBudget2(id, user_id, category, month, year);
        if (isBudgetExist.length != 0) {
            return res.status(409).json({
                status: "false",
                message: `Dữ liệu ngân sách mới trùng với ngân sách đã tạo cho danh mục '${category_name}' trong tháng ${month}/${year}`
            });
        }
        const affectedRows = await BudgetModel.updateBudget(id, valid_data);
        if (affectedRows == 1) {
            return res.status(200).send({
                status: "success",
                message: 'Sửa ngân sách chi tiêu thành công'
            });
        }

    } catch (error) {
        console.log(error.message);
        return res.status(500).json({ status: "false", message: "Có lỗi ở phía máy chủ" });
    }
}

export const deleteBudget = async (req, res) => {
    try {
        const user_id = parseInt(req.user.id);
        const profile = await UserModel.getProfile(user_id);
        if (!profile) {
            return res.status(404).json({
                status: "false",
                message: 'Người dùng không tồn tại'
            });
        }
        const id = parseInt(req.params.id);
        if (!isValidId(id)) {
            return res.status(400).send({
                status: "false",
                message: "Mã ngân sách không hợp lệ"
            });
        }
        // Không tìm thấy giao dịch
        const budget_data = await BudgetModel.getBudget(id, user_id);
        if (!budget_data) {
            return res.status(404).send({
                status: "false",
                message: "Không tìm thấy ngân sách để xóa"
            });
        }
        // Tìm thấy ngân sách
        const affectedRows = await BudgetModel.deleteBudget(id);
        if (affectedRows == 1) {
            return res.status(200).send({
                status: "success",
                message: `Xóa ngân sách chi tiêu cho danh mục '${budget_data.category_name}' trong tháng ${budget_data.month}/${budget_data.year} thành công`,
            });
        }
    } catch (error) {
        console.log(error.message);
        return res.status(500).json({ status: "false", message: "Có lỗi ở phía máy chủ" });
    }
}