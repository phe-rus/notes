import {
	createRequestHandler,
	RouterServer,
	renderRouterToString,
} from "@tanstack/react-router/ssr/server";
import { getRouter } from "./router";

type RenderProps = {
	request: Request;
};

export async function render({ request }: RenderProps) {
	const handler = createRequestHandler({
		request: request,
		createRouter: getRouter,
	});

	return handler(({ request, responseHeaders, router }) =>
		renderRouterToString({
			router: router,
			// @ts-expect-error
			request: request,
			responseHeaders: responseHeaders,
			children: <RouterServer router={router} />,
		}),
	);
}
