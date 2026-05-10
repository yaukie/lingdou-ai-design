<script lang="ts" setup>
import { NButton, NResult } from 'naive-ui'
import { useRouter } from 'vue-router'

const router = useRouter()

// 刷新页面返回首页
function goHome() {
  router.push('/')
}
</script>

<template>
  <div class="flex h-full dark:bg-neutral-800">
    <div class="px-4 m-auto space-y-4 text-center max-[400px]">
      <n-result status="500" title="服务器连接中，请稍后再试～" description="服务器出错可能说明该雇更多程序员了">
        <template #footer>
          <NButton type="primary" style="cursor: pointer;" @click="goHome">刷新</NButton>
        </template>
      </n-result>
    </div>

		<!-- 协议政策 -->
		<div class="footer">
			<span>Copyright © yuenbin All Rights Reserved.</span>
			<span> <a href="https://beian.miit.gov.cn/" target="_blank">鲁ICP备2022030126号-1 </a> </span>
		</div>
  </div>
</template>
<style scoped>
.footer {
	height: 40px;
	line-height: 40px;
	position: fixed;
	bottom: 0;
	width: 100%;
	text-align: center;
	color: rgba(0, 0, 0, 0.45);
	font-family: Arial;
	font-size: 14px;
	letter-spacing: 1px;
}
</style>
