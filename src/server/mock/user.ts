import koaRouter from 'koa-router';
import { v4 as uuidv4 } from 'uuid';
const router = koaRouter();

router.post('/api/user/login', async (req) => {
  return (req.body = {
    code: 0,
    msg: '成功',
    data: {
      username: 'hu.lei',
      token: uuidv4(),
      refreshToken: uuidv4(),
      userId: uuidv4(),
    },
  });
});

router.get('/api/user/refresh', async (req) => {
  return (req.body = {
    code: 0,
    msg: '成功',
    data: {
      token: uuidv4(),
      refreshToken: uuidv4(),
    },
  });
});

let code = '0200002';
let maraa = true;
let marab = true;
router.get('/api/user/list', async (req) => {
  const currentTimeStamp = Date.now() + 3000;

  while (Date.now() < currentTimeStamp) {
    //
  }
  if (maraa) {
    maraa = false;
    code = '0200002';
  } else {
    code = 0;
  }
  return (req.body = {
    code: code,
    msg: '成功',
    data: [],
  });
});

router.get('/api/user/listb', async (req) => {
  const currentTimeStamp = Date.now() + 3000;

  while (Date.now() < currentTimeStamp) {
    //
  }
  if (marab) {
    marab = false;
    code = '0200002';
  } else {
    code = 0;
  }
  return (req.body = {
    code: code,
    msg: '成功',
    data: [],
  });
});
export default router;
