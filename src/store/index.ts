import { createStore, Store, useStore as baseUseStore } from 'vuex';
import userModule, { UserInfo } from './modules/user';
import cancelReqModule, { CancelReq } from './modules/cancel';

export interface RootState {
    user: UserInfo;
    cancelReq: CancelReq;
}

export const store = createStore<RootState>({
    modules: {
        user: userModule,
        cancelReq: cancelReqModule
    }
});
