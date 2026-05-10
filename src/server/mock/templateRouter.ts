import koaRouter from 'koa-router';
import { v4 as uuidv4 } from 'uuid';
const router = koaRouter();
const Template = require('../models/Template')
import { successResponseWrap, failResponseWrap } from '../utils/response.js'

// 1. 接口：查询所有模板
router.get('/api/template/all', async (req, res) => {
    try {
        const templates = await Template.find().sort({ createTime: -1 })
        successResponseWrap( '查询所有模板成功', templates)
    } catch (error) {
        failResponseWrap(error.message)
    }
})

// 2. 接口：新增模板
router.post('/api/template/add', async (req, res) => {
    try {
        const { name, width, height, bgColor, elements } = req.body

        // 验证必填参数
        if (!name || !width || !height || !bgColor) {
            return sendError(res, '模板名称、宽度、高度、背景色不能为空')
        }

        // 创建新模板
        const newTemplate = new Template({
            name,
            width,
            height,
            bgColor,
            elements: elements || []
        })

        await newTemplate.save()
        successResponseWrap( '新增模板成功', newTemplate)
    } catch (error) {
        failResponseWrap( error.message)
    }
})

// 3. 接口：删除模板（根据ID）
router.delete('/api/template/delete/:id', async (req, res) => {
    try {
        const { id } = req.params

        const deletedTemplate = await Template.findByIdAndDelete(id)
        if (!deletedTemplate) {
            return failResponseWrap( '模板不存在，删除失败')
        }

        successResponseWrap( '删除模板成功')
    } catch (error) {
        failResponseWrap( error.message)
    }
})

// 4. 接口：查询单个模板（根据ID）
router.get('/api/template/detail/:id', async (req, res) => {
    try {
        const { id } = req.params

        const template = await Template.findById(id)
        if (!template) {
            return failResponseWrap( '模板不存在，查询失败')
        }

        successResponseWrap( '查询单个模板成功', template)
    } catch (error) {
        failResponseWrap( error.message)
    }
})

// 导出路由
export default router ;
