import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
	return (
		<div style={{ display: "grid", placeItems: "center", height: "100vh" }}>
			<SignIn routing="hash" redirectUrl="/dashboard" />
		</div>
	);
}
