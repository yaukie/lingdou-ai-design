import koaRouter from "koa-router";
const router = koaRouter();
const Work = require('../models/Work')
const { uploadWork } = require('../config/upload')
import {successResponseWrap,failResponseWrap} from "../utils/response.js";

const path = require('path')

// 1. 接口：保存作品（支持同时上传作品图片）
router.post('/api/work/save', uploadWork.single('workImage'), async (req) => {
    try {
        const { title, userId, canvasJson } = req.body

        // 验证必填参数
        if (!title || !canvasJson) {
            return failResponseWrap( '作品标题、画布JSON数据不能为空')
        }

        // 处理画布JSON（字符串转对象）
        let parsedCanvasJson = {}
        try {
            parsedCanvasJson = JSON.parse(canvasJson)
        } catch (error) {
            return failResponseWrap( '画布JSON格式错误，无法解析')
        }

        // 处理上传图片路径
        let imageUrl = ''
        if (req.file) {
            // 保存相对路径（前端可通过该路径访问图片）
            imageUrl = `/uploads/works/${req.file.filename}`
        }

        // 创建新作品
        const newWork = new Work({
            title,
            userId: userId || 'guest',
            canvasJson: parsedCanvasJson,
            imageUrl
        })

        await newWork.save()
        successResponseWrap( '保存作品成功', newWork)
    } catch (error) {
        failResponseWrap(error.message)
    }
})

// 2. 接口：查询用户作品列表（默认查询guest用户）
router.get('/api/work/list/:userId?', async (req) => {
    try {
        const { userId } = req.params
        const targetUserId = userId || 'guest'

        const works = await Work.find({ userId: targetUserId }).sort({ updateTime: -1 })
        successResponseWrap( '查询作品列表成功', works)
    } catch (error) {
        failResponseWrap( error.message)
    }
})

// 3. 接口：删除作品（根据ID）
router.delete('/api/work/delete/:id', async (req) => {
    try {
        const { id } = req.params

        const deletedWork = await Work.findByIdAndDelete(id)
        if (!deletedWork) {
            return sendError(res, '作品不存在，删除失败')
        }

        successResponseWrap('删除作品成功',null)
    } catch (error) {
        failResponseWrap( error.message)
    }
})

// 4. 接口：查询单个作品（根据ID，用于继续编辑）
router.get('/api/work/detail/:id', async (req) => {
    try {
        const { id } = req.params

        const work = await Work.findById(id)
        if (!work) {
            return sendError(res, '作品不存在，查询失败')
        }

        successResponseWrap( '查询单个作品成功', work)
    } catch (error) {
        failResponseWrap(error.message)
    }
})

export default router ;
