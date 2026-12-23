import type {Arena,Settings} from "./arena";
import type {Judgment} from "./judge";
export type RoomView={code:string;title:string;settings:Settings;seats:{name:string}[];seat:number;arena:Arena|null;result:Judgment|null};
