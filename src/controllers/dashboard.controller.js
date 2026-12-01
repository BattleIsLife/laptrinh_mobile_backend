import DashboardModel from '../models/dashboard.model.js';
import { isValidId } from '../utils/debt_validation.js';
const serverError = (res) => res.status(500).json({
    status: "false",
    code: "INTERNAL_SERVER_ERROR",
    message: "Có lỗi ở phía máy chủ"
});
export const getDashboardData = async (req, res) => {
    const userId = req.user?.id;
    if (!isValidId(userId)) {
        return res.status(401).json({ status: "false", message: "Token không chứa ID người dùng hợp lệ" });
    }try {
        const dashboardData = await dashboardmodel.getDashboardData(userId);
        return res.status(200).json({ status: "success", data: dashboardData });
    } catch (error) {
        console.error("lấy dữ liệu trang chủ thất bại:", error);
        return serverError(res);
    }   
   } 
