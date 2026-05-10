// 引入multer、path（Node.js内置）
const multer = require('multer')
const path = require('path')
const { v4: uuidv4 } = require('uuid')

// 1. 配置素材上传存储
const materialStorage = multer.diskStorage({
    // 存储目录（相对路径，自动创建uploads/materials目录，需确保uploads存在）
    destination: (req, file, cb) => {
        const dir = path.join(__dirname, '../uploads/materials')
        cb(null, dir)
    },
    // 文件名（避免重复，使用uuid + 原文件名）
    filename: (req, file, cb) => {
        const uniqueFileName = `${uuidv4()}-${file.originalname}`
        cb(null, uniqueFileName)
    }
})

// 2. 配置作品图片上传存储
const workStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join(__dirname, '../uploads/works')
        cb(null, dir)
    },
    filename: (req, file, cb) => {
        const uniqueFileName = `${uuidv4()}-${file.originalname}`
        cb(null, uniqueFileName)
    }
})

// 3. 文件类型过滤（仅允许图片格式）
const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/svg+xml']
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true)
    } else {
        cb(new Error('仅允许上传JPG、PNG、GIF、SVG格式图片！'), false)
    }
}

// 4. 创建上传实例
const uploadMaterial = multer({
    storage: materialStorage,
    fileFilter: fileFilter,
    limits: { fileSize: 10 * 1024 * 1024 } // 限制文件大小10MB
})

const uploadWork = multer({
    storage: workStorage,
    fileFilter: fileFilter,
    limits: { fileSize: 20 * 1024 * 1024 } // 作品图片限制20MB
})

// 5. 导出上传实例
module.exports = {
    uploadMaterial,
    uploadWork
}
