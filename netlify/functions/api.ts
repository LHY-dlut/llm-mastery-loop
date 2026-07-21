import serverless from "serverless-http";
import { createApp } from "../../server";

let handlerPromise: Promise<ReturnType<typeof serverless>> | undefined;

const getHandler = () => {
  handlerPromise ||= createApp({ serveFrontend: false }).then((app) => serverless(app));
  return handlerPromise;
};

export const handler = async (event: Parameters<Awaited<ReturnType<typeof getHandler>>>[0], context: Parameters<Awaited<ReturnType<typeof getHandler>>>[1]) => {
  const apiHandler = await getHandler();
  return apiHandler(event, context);
};
