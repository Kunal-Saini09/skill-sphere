import { Suspense } from "react";
import Login from "../(home)/login";

export default function LoginPage() {
    return (
        <Suspense fallback={null}>
            <Login />
        </Suspense>
    );
}