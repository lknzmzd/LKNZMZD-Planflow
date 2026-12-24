import {handleShared} from '../../server/shared.js';
export const onRequestPost=({request,env})=>handleShared(request,env);
