// 引入mongoose
const mongoose = require('mongoose')

// 连接MongoDB（本地数据库，数据库名：fabric_editor_db）
const connectDB = async () => {
    try {
        await mongoose.connect('mongodb://127.0.0.1:27017/fabric_editor_db', {
            useNewUrlParser: true,
            useUnifiedTopology: true
        })
        console.log('MongoDB 连接成功 ✅')
    } catch (error) {
        console.error('MongoDB 连接失败 ❌：', error.message)
        process.exit(1) // 连接失败退出进程
    }
}

// 导出连接方法
module.exports = connectDB
