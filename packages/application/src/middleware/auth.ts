import { redirect } from "@tanstack/react-router";
import { createMiddleware } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { getAuth } from "@start-concepts/shared-packages/auth";
import { env } from "cloudflare:workers";


export const authMiddleware = createMiddleware().server(

    async ({ next, request }) => {
        const auth = getAuth(env.DB);
        const headers = getRequestHeaders();
        const session = await auth.api.getSession({ headers })
        if (!session) {
            throw redirect({ to: "/signup" })
        }
        return await next()
    }
);