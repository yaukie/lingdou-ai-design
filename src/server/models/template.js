const mongoose = require('mongoose')

// 定义模板Schema（与前端模板数据结构兼容）
const templateSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, '模板名称不能为空'],
        trim: true
    },
    width: {
        type: Number,
        required: [true, '画布宽度不能为空'],
        min: [100, '画布宽度不能小于100']
    },
    height: {
        type: Number,
        required: [true, '画布高度不能为空'],
        min: [100, '画布高度不能小于100']
    },
    bgColor: {
        type: String,
        required: [true, '背景色不能为空'],
        default: '#f9f9f9'
    },
    elements: {
        type: Array,
        default: [] // 存储模板预设元素（与前端elem结构一致）
    },
    createTime: {
        type: Date,
        default: Date.now
    }
})

// 创建并导出模板模型
module.exports = mongoose.model('Template', templateSchema)
