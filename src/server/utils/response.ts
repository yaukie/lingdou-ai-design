export const successResponseWrap = (msg,data: unknown) => {
    return {
        success: true,
        code: 200,
        msg: '操作成功',
        data,
        timestamp: new Date().getTime(),
    };
};

export const failResponseWrap = (msg) => {
    return {
        success: false,
        code: -1,
        msg: msg,
        data:null,
        timestamp: new Date().getTime(),
    };
};

