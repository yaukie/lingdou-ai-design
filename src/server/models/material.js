const mongoose = require('mongoose')

// 定义素材Schema
const materialSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, '素材名称不能为空'],
        trim: true
    },
    url: {
        type: String,
        required: [true, '素材路径不能为空'] // 存储素材图片本地路径
    },
    type: {
        type: String,
        enum: ['image', 'svg'],
        default: 'image',
        required: [true, '素材类型不能为空']
    },
    createTime: {
        type: Date,
        default: Date.now
    }
})

// 创建并导出素材模型
module.exports = mongoose.model('Material', materialSchema)
