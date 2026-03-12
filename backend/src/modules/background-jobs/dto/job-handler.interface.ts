export interface IJobHandler<T = any> {
    handle(payload: T): Promise<void>;
}
