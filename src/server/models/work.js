const mongoose = require('mongoose')

// 定义作品Schema
const workSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, '作品标题不能为空'],
        trim: true
    },
    userId: {
        type: String,
        required: [true, '用户ID不能为空'], // 简化版，后续可扩展用户认证
        default: 'guest' // 游客用户默认值
    },
    canvasJson: {
        type: Object,
        required: [true, '画布JSON数据不能为空'] // 存储fabric画布完整JSON（用于继续编辑）
    },
    imageUrl: {
        type: String,
        default: '' // 作品图片存储路径（可选）
    },
    createTime: {
        type: Date,
        default: Date.now
    },
    updateTime: {
        type: Date,
        default: Date.now
    }
})

// 保存前更新updateTime
workSchema.pre('save', function (next) {
    this.updateTime = Date.now()
    next()
})

// 创建并导出作品模型
module.exports = mongoose.model('Work', workSchema)
