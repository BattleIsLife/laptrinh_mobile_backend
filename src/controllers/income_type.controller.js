import IncomeTypeModel from "../models/income_type.model.js";

export const getIncomeTypes = async (req, res) => {
    try{
        const types = await IncomeTypeModel.getIncomeTypes();
        return res.status(200).send({
            status: "success",
            data: types
        });
    } catch (error) {
        console.log(error.message);
        return res.status(500).json({ status: "false", message: "Có lỗi ở phía máy chủ" });
    }
}