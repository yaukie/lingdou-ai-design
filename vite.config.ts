import { defineConfig,loadEnv } from 'vite'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ArcoResolver } from 'unplugin-vue-components/resolvers'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default ({mode}) =>{
    const IS_PROD = mode === 'production';
    const envPrefix = 'VITE_API_';
    const {  VITE_API_BASE_URL } = loadEnv(mode, process.cwd(), envPrefix);
    console.log('env', loadEnv(mode,process.cwd()));
    return defineConfig({
        base: IS_PROD ? VITE_API_BASE_URL : '/smart-lingdou-editor',
        build: {
            // 使用 terser 插件定制压缩选项
            terserOptions: {
                compress: {
                    drop_console: IS_PROD,
                    drop_debugger: IS_PROD,
                },
            },
        },
        plugins: [vue(),
            // 自动按需引入组件
            AutoImport({
                resolvers: [
                    ArcoResolver({
                        // importStyle: 'less',
                    }),
                ],
                imports: ['vue', 'vue-router', 'pinia', '@vueuse/core'],
                eslintrc: {
                    enabled: true,
                },
            }),
            Components({
                directoryAsNamespace: true,
                resolvers: [
                    // 自动引入arco
                    ArcoResolver({
                        // importStyle: 'less',
                        resolveIcons: true,
                    }),
                ],
            }),
        ],
        resolve: {
            alias: {
                '@': resolve(__dirname, './src'),
                'fabric': resolve(__dirname, './node_modules/fabric/dist/fabric.js'),
            },
            extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.vue'],
        },
        // 预构建 fabric 依赖
        optimizeDeps:{
            include:['fabric']
        },
        server: {
            open: true, // 启动项目自动打开浏览器
            port: 5173, // 默认端口（可修改）
            host: '0.0.0.0', // 允许局域网访问
            proxy: {
                '/api': {
                    target: 'http://127.0.0.1:7878',
                    changeOrigin: true, // 是否将请求header中的origin修改为目标地址
                    // rewrite: (path) => path.replace(/^\/api/, ''),
                },
            }
        }
    })
}

