type Role = "editor" | "courses-team";

type Account = {
	id: number;
	email: string;
	password: string;
	role: Role;
};

type Admin = { id: number; email: string };

// The admin creates a fresh account for each test: the spec can be replayed
// and never changes the password of a seeded user.
const createAccount = (role: Role) => {
	const stamp = Date.now().toString(36);
	const account = {
		email: `${role}-${stamp}@e2e.test`,
		password: `mdp-${stamp}`,
		role,
	};
	return cy
		.request("POST", "/api/users?depth=0", {
			...account,
			firstName: "Compte",
			lastName: "E2E",
		})
		.its("body.doc.id")
		.then((id: number): Account => ({ ...account, id }));
};

const login = ({ email, password }: Pick<Account, "email" | "password">) =>
	cy.request({
		method: "POST",
		url: "/api/users/login",
		body: { email, password },
		failOnStatusCode: false,
	});

const statusOf = (options: Partial<Cypress.RequestOptions>) =>
	cy.request({ ...options, failOnStatusCode: false }).its("status");

describe("Admin — account page", () => {
	beforeEach(() => {
		cy.loginAsAdmin();
		cy.request("/api/users/me").its("body.user").as("admin");
	});

	for (const role of ["editor", "courses-team"] as const) {
		describe(`as ${role}`, () => {
			beforeEach(() => {
				createAccount(role)
					.as("account")
					.then((account) => login(account).its("status").should("eq", 200));
			});

			it("opens its account page, with its e-mail and role read-only", () => {
				cy.get<Account>("@account").then((account) => {
					cy.visitAdmin("/account");
					cy.get("#field-email")
						.should("have.value", account.email)
						.and("be.disabled");
					cy.get("#field-role").should("have.class", "read-only");
					cy.get("#field-firstName").should("be.enabled");
					cy.get("#change-password").should("be.enabled");
					cy.get("#force-unlock").should("not.exist");
					cy.get("#nav-courses").should("exist");
					cy.get("#nav-users").should("not.exist");

					cy.visit("/admin");
					cy.get("#card-courses").should("exist");
					cy.get("#card-users").should("not.exist");
				});
			});

			it("changes its password, reaches no other account and cannot promote itself", () => {
				cy.get<Account>("@account").then((account) => {
					cy.get<Admin>("@admin").then((admin) => {
						const own = `/api/users/${account.id}`;
						const someoneElse = `/api/users/${admin.id}`;

						cy.request("/api/users?limit=0&depth=0")
							.its("body.docs")
							.should("have.length", 1)
							.its("0.id")
							.should("eq", account.id);
						statusOf({ url: someoneElse }).should("eq", 404);
						statusOf({
							method: "PATCH",
							url: someoneElse,
							body: { firstName: "Modifié" },
						}).should("eq", 403);
						statusOf({ method: "DELETE", url: someoneElse }).should("eq", 403);
						statusOf({ method: "DELETE", url: own }).should("eq", 403);
						statusOf({
							method: "POST",
							url: "/api/users",
							body: {
								email: `autre-${account.email}`,
								password: account.password,
								role: "admin",
							},
						}).should("eq", 403);
						statusOf({
							method: "POST",
							url: "/api/users/unlock",
							body: { email: admin.email },
						}).should("eq", 403);

						cy.request("PATCH", `${own}?depth=0`, {
							firstName: "Prénom modifié",
							role: "admin",
							email: `autre-${account.email}`,
						})
							.its("body.doc")
							.should("include", {
								firstName: "Prénom modifié",
								role,
								email: account.email,
							});

						// Saved through the API: typed in the form, the new password is
						// validated by a server round trip a test cannot wait on reliably.
						const newPassword = `${account.password}-nouveau`;
						cy.request("PATCH", own, { password: newPassword });
						login(account).its("status").should("eq", 401);
						login({ ...account, password: newPassword })
							.its("status")
							.should("eq", 200);
					});
				});
			});
		});
	}

	it("still lets admins manage every account", () => {
		createAccount("editor").then((account) => {
			cy.get<Admin>("@admin").then((admin) => {
				const renamed = `renomme-${account.email}`;

				cy.request("/api/users?limit=0&depth=0")
					.its("body.docs")
					.then((docs: { id: number }[]) => {
						expect(docs.map(({ id }) => id)).to.include.members([
							admin.id,
							account.id,
						]);
					});
				cy.request("PATCH", `/api/users/${account.id}?depth=0`, {
					role: "courses-team",
					email: renamed,
				})
					.its("body.doc")
					.should("include", { role: "courses-team", email: renamed });
				statusOf({
					method: "POST",
					url: "/api/users/unlock",
					body: { email: renamed },
				}).should("eq", 200);

				cy.visitAdmin(`/collections/users/${account.id}`);
				cy.get("#nav-users").should("exist");
				cy.get("#field-email").should("be.enabled");
				cy.get("#field-role").should("not.have.class", "read-only");
				cy.get("#force-unlock").should("exist");

				cy.visit("/admin");
				cy.get("#card-users").should("exist");

				statusOf({ method: "DELETE", url: `/api/users/${account.id}` }).should(
					"eq",
					200,
				);
			});
		});
	});
});
