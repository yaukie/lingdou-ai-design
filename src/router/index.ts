import { storageSet } from '@fe-hl/shared';
import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router';
// 导入页面组件
// const Home = () => import('@/views/Home')
const Editor = () => import('@/views/Editor')
// const MyWorks = () => import('@/views/MyWorks')
// const Tutorial = () => import('@/views/Tutorial')

const routes: Array<RouteRecordRaw> = [
    {
        path: '/',
        name: 'Editor',
        component: Editor,
        meta: { title: '灵豆设计' }
    },
  {
    path: '/login',
    name: 'Login',
    meta: { title: '登录' },
    component: () => import('@/views/Login'),
  },
  // 404路由重定向
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/home',
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { left: 0, top: 0 };
  },
});

const routerGo = router.go;
router.go = (...args) => {
  storageSet('BACK', 'BACK');
  routerGo.apply(this, args);
};

export default router;
