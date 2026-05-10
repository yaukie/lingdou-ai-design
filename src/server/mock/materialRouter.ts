import koaRouter from 'koa-router';
import { v4 as uuidv4 } from 'uuid';
const router = koaRouter();
const Material = require('../models/Material')
const { uploadMaterial } = require('../config/upload')
const { successResponseWrap,failResponseWrap } = require('../utils/response.js')

// 1. 接口：上传素材图片
router.post('/api/material/upload', uploadMaterial.single('materialImage'), async (req, res) => {
    try {
        const { name } = req.body

        // 验证文件是否上传成功
        if (!req.file) {
            return failResponseWrap('请选择要上传的素材图片')
        }

        // 素材名称（默认使用文件名，可由前端传入）
        const materialName = name || req.file.originalname

        // 素材相对路径
        const materialUrl = `/uploads/materials/${req.file.filename}`

        // 创建新素材
        const newMaterial = new Material({
            name: materialName,
            url: materialUrl,
            type: 'image'
        })

        await newMaterial.save()
        successResponseWrap( '上传素材成功', newMaterial)
    } catch (error) {
        failResponseWrap( error.message)
    }
})

// 2. 接口：查询所有素材
router.get('/api/material/all', async (req, res) => {
    try {
        const materials = await Material.find().sort({ createTime: -1 })
        successResponseWrap( '查询所有素材成功', materials)
    } catch (error) {
        failResponseWrap( error.message)
    }
})

// 3. 接口：删除素材（根据ID）
router.delete('/api/material/delete/:id', async (req, res) => {
    try {
        const { id } = req.params

        const deletedMaterial = await Material.findByIdAndDelete(id)
        if (!deletedMaterial) {
            return sendError(res, '素材不存在，删除失败')
        }

        successResponseWrap( '删除素材成功',null)
    } catch (error) {
        failResponseWrap( error.message)
    }
})

// 导出路由
export default router;
