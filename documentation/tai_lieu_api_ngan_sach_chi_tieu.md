# Tài liệu API Ngân sách chi tiêu (Budget)

## Mục lục
- [1. Lấy thông tin 1 ngân sách chi tiêu](#1-lấy-thông-tin-1-ngân-sách-chi-tiêu)
- [2. Lấy danh sách ngân sách chi tiêu](#2-lấy-danh-sách-ngân-sách-chi-tiêu)
- [3. Tạo ngân sách chi tiêu](#3-tạo-ngân-sách-chi-tiêu)
- [4. Cập nhật ngân sách chi tiêu](#4-cập-nhật-ngân-sách-chi-tiêu)
- [5. Xóa ngân sách chi tiêu](#5-xóa-ngân-sách-chi-tiêu)

## Lưu ý: Tất cả các API đều Yêu cầu đăng nhập thành công trước đó. Gửi JWT nhận được từ API đăng nhập qua header `Authorization`, theo kiểu xác thực Bearer.
## 1. Lấy thông tin 1 ngân sách chi tiêu
- Tên: API lấy danh sách ngân sách
- Endpoint: GET `/api/budget/:id`
- Mô tả: Lấy chi tiết một bản ghi ngân sách dựa trên mã ngân sách và mã người dùng cùng với một số chỉ số thống kê trực quan.
- `Content-type: application/json `
- **Request body mẫu (có thể để trống)**:

```json
{
	
}
```

-**Response body**:
```json
// Thành công (HTTP Code `200`)
{ 
    "status": "success",
    "message":"Lấy thông tin ngân sách thành công",
    "data": {
        "id": 3,
        "category_id": 17, 
        "category_name": "Mua sắm", 
        "month": "5", 
        "year": "2026", 
        "budget_amount":1000000.00, 
        "spent_amount": 1200000.00, 
        "remaining_amount": -200000.00,
        "usage_percentage": 120, 
        "transaction_count": 3, 
        "status": "Vượt ngân sách",
        "daily_safe_allowance": 0 
    }
} 

```

```json
// Trường hợp không tìm thấy người dùng (HTTP Code `404`)
{
    "status": "false",
    "message": "Người dùng không tồn tại"
}
```

```json
// Trường hợp mã ngân sách không hợp lệ (HTTP Code `400`)
{
    "status": "false",
    "message": "Mã ngân sách không hợp lệ"
}
```

```json
// Trường hợp không tìm thấy ngân sách (HTTP Code `404`)
{
    "status": "false",
    "message": "Không tìm thấy ngân sách"
}

```

## 2. Lấy danh sách ngân sách chi tiêu
- Tên: API lấy danh sách ngân sách
- Endpoint: GET `/api/budget` 
(Query String: khoảng thời gian lấy dữ liệu mặc định là tháng này năm này, vd: /api/budget?month=11&year=2026)
- Mô tả: Lấy danh sách các ngân sách người dùng đã tạo trong tháng cùng với các chỉ số thống kê trực quan.
- `Content-type: application/json `
- **Request body mẫu (có thể để trống, chủ yếu gửi phạm vi cần lấy dữ liệu qua Query String)**:

```json
{

}
```

- **Response body**:
```json
// Thành công (HTTP Code `200`)
{ 
    "status": "success",
    "message": "Lấy thông tin ngân sách thành công",
    "period": {
        "month": 5,
        "year": 2026,
        "days_remaining": 0
    },
    "summary": {
        "total_budget": 13800000,
        "total_spent": 13350000,
        "total_remaining": 450000,
        "usage_percentage": 96.74,
        "budget_count": 5, // số ngân sách đã tạo
        "normal_count": 2, // số ngân sách trong ngưỡng an toàn
        "warning_count": 2, // số ngân sách trong ngưỡng cảnh báo
        "exceeded_count": 1 // số ngân sách vượt ngưỡng
    },
    "data": [
        {
            "id": 1,
            "category_id": 6,
            "category_name": "Thuê nhà",
            "budget_amount": 6500000,
            "spend_amount": 6500000,
            "remaining_amount": 0,
            "usage_percentage": 100, // mức sử dụng ngân sách
            "transaction_count": 1, // số giao dịch thuộc loại chi tiêu đó
            "status": "Cảnh báo", // mức sử dụng từ 80-100% sẽ bị cảnh báo, dưới 80 là an toàn và trên 100 là vượt ngân sách
            "daily_safe_allowance": null // số tiền tối đa tiêu hàng ngày cho đến hết tháng để ko vượt quá ngân sách chú ý nếu ngân sách trong quá khứ hoặc tương lai (tháng và năm xem ngân sách khác tháng và năm hiện tại thì sẽ có giá trị là null)
        },
        {
            "id": 2,
            "category_id": 1,
            "category_name": "Ăn uống",
            "budget_amount": 4500000,
            "spend_amount": 4300000,
            "remaining_amount": 200000,
            "usage_percentage": 95.56,
            "transaction_count": 2,
            "status": "Cảnh báo",
            "daily_safe_allowance": null
        },
        {
            "id": 3,
            "category_id": 8,
            "category_name": "Xăng xe",
            "budget_amount": 800000,
            "spend_amount": 600000,
            "remaining_amount": 200000,
            "usage_percentage": 75,
            "transaction_count": 1,
            "status": "An toàn",
            "daily_safe_allowance": null
        },
        {
            "id": 4,
            "category_id": 17,
            "category_name": "Mua sắm",
            "budget_amount": 1000000,
            "spend_amount": 1200000,
            "remaining_amount": -200000,
            "usage_percentage": 120,
            "transaction_count": 1,
            "status": "Vượt ngân sách",
            "daily_safe_allowance": null
        },
        {
            "id": 5,
            "category_id": 20,
            "category_name": "Giải trí",
            "budget_amount": 1000000,
            "spend_amount": 750000,
            "remaining_amount": 250000,
            "usage_percentage": 75,
            "transaction_count": 1,
            "status": "An toàn",
            "daily_safe_allowance": null
        }
    ],
    "total_items": 5
} 

```

```json
// Trường hợp không tìm thấy người dùng (HTTP Code `404`)
{
	"status": "false",
    "message": "Người dùng không tồn tại"

}
```

## 3. Tạo ngân sách chi tiêu
- Tên: API tạo ngân sách
- Endpoint: POST `/api/budget`
- Mô tả: Tạo ngân sách chi tiêu mới dựa trên dữ liệu gửi lên. Có kiểm tra xem ngân sách cho danh mục đó đã được tạo trong tháng đó chưa 
- `Content-type: application/json `
- **Request body mẫu (có thể để trống)**:

```json
{
    "category": 17, 
    "amount": "1000000", 
    "month":12, 
    "year":2026, 
}

```

- **Response body**:
```json
// Thành công (HTTP Code `201`)
{
	"status": "success",
    "message":"Tạo ngân sách chi tiêu cho danh mục ‘<danh mục chi tiêu>’ thành công",
}

```

```json
// Trường hợp không tìm thấy người dùng (HTTP Code `404`)
{
	"status": "false",
    "message": "Người dùng không tồn tại"
}
```
```json
// Trường hợp ngân sách cho danh mục trong tháng đã có (HTTP Code `409`)
{
	"status": "false",
    "message": "Bạn đã tạo ngân sách cho danh mục ‘<danh mục chi tiêu>’ trong tháng <month>/<year>"
}
```
```json
// Trường hợp dữ liệu không hợp lệ (HTTP Code `404`)
{
    "status": "false",
    "message": "Dữ liệu đầu vào không hợp lệ",
    "errors": {
        "category_id": "Bạn chưa chọn danh mục chi tiêu cho ngân sách / Không tìm thấy danh mục chi tiêu tương ứng",
        "amount": "Số tiền cho ngân sách không được để trống/ Số tiền phải là một chuỗi ký tự số / Số tiền không được âm, giá trị tối thiểu là 1 và chứa tối đa 13 chữ số, không được phần thập phân",
        "month": "Bạn chưa chọn tháng cho ngân sách / Tháng không hợp lệ (là số tự nhiên và có giá trị từ 1-12)",
        "year": "Bạn chưa chọn năm cho ngân sách / Năm không hợp lệ (là số tự nhiên và phải lớn hơn 1900)",
    }
}
```

## 4. Cập nhật ngân sách chi tiêu
- Tên: API cập nhật ngân sách
- Endpoint: PUT `/api/budget/:id`
- Mô tả: Cập nhật thông tin ngân sách đã có. Có kiểm tra dữ liệu mới có trùng danh mục và thời gian với ngân sách khác đã có ko 
- `Content-type: application/json `
- **Request body mẫu**:

```json
{
    "category": 17, 
    "amount": "2000000", 
    "month":12, 
    "year":2026, 
}
```

- **Response body**:
```json
// Thành công (HTTP Code `200`)
{ 
    "status": "success",
    "message":"Sửa ngân sách chi tiêu cho danh mục ‘<danh mục chi tiêu>’ thành công",
} 
```

```json
// Trường hợp không tìm thấy người dùng (HTTP Code `404`)
{
	"status": "false",
    "message": "Người dùng không tồn tại"
}
```

```json
// Trường hợp mã ngân sách không hợp lệ (HTTP Code `400`)
{
    "status": "false",
    "message": "Mã ngân sách không hợp lệ"
}
```

```json
// Trường hợp không tìm thấy ngân sách (HTTP Code `404`)
{
    "status": "false",
    "message": "Không tìm thấy ngân sách để cập nhật"
}
```

```json
// Trường hợp ngân sách cho danh mục trong tháng đã có (HTTP Code `409`)
{
    "status": "false",
    "message": "Dữ liệu ngân sách mới trùng với ngân sách đã tạo cho danh mục ‘<danh mục chi tiêu>’ trong tháng <month>/<year>"
}
```

```json
// Trường hợp dữ liệu không hợp lệ (HTTP Code `404`)
{
    "status": "false",
    "message": "Dữ liệu đầu vào không hợp lệ",
    "errors": {
        "category_id": "Bạn chưa chọn danh mục chi tiêu cho ngân sách / Không tìm thấy danh mục chi tiêu tương ứng",
        "amount": "Số tiền cho ngân sách không được để trống/ Số tiền phải là một chuỗi ký tự số / Số tiền không được âm, giá trị tối thiểu là 1 và chứa tối đa 13 chữ số, không được phần thập phân",
        "month": "Bạn chưa chọn tháng cho ngân sách / Tháng không hợp lệ (là số tự nhiên và có giá trị từ 1-12)",
        "year": "Bạn chưa chọn năm cho ngân sách / Năm không hợp lệ (là số tự nhiên và phải lớn hơn 1900)",
    }
}
```

## 5. Xóa ngân sách chi tiêu
- Tên: API xóa ngân sách 
- Endpoint: DELETE `/api/budget/:id`
- Mô tả: Xóa ngân sách đã có theo mã người dùng và mã ngân sách
- `Content-type: application/json `
- **Request body mẫu**:

```json
{

}
```

- **Respond body**:
```json
// Thành công (HTTP Code `200`)
{
	"status":"success",
	"message":"Xóa ngân sách chi tiêu cho danh mục '<danh mục chi tiêu>' trong tháng <month>/<year> thành công"
}
```

```json
// Trường hợp không tìm thấy người dùng (HTTP Code `404`)
{
	"status": "false",
    "message": "Người dùng không tồn tại"   
}
```

```json
// Trường hợp mã ngân sách không hợp lệ (HTTP Code `400`)
{
    "status": "false",
    "message": "Mã ngân sách không hợp lệ"
}
```

```json
// Trường hợp không tìm thấy ngân sách (HTTP Code `404`)
{
    "status": "false",
    "message": "Không tìm thấy ngân sách để xóa"
}

```