(async () => {
    const headers = document.querySelectorAll(".site-header");
    if (!headers.length) return;

    const links = [
        ["index.html", "Home"],
        ["explore.html", "Explore supplies"],
        ["wanted.html", "Wanted board"],
        ["projects.html", "Craft projects"],
        ["my-listings.html", "My listings"],
        ["my-projects.html", "My projects"],
        ["inbox.html", "Inbox"],
        ["signin.html", "Sign in", "sign-in"],
        ["listing.html", "Share supplies", "button button-small"],
        ["project-form.html", "Share a project", "button button-small"],
    ];
    const currentPage = location.pathname.split("/").pop() || "index.html";
    const activePage = currentPage === "project.html" ? "projects.html" : currentPage;
    const navigations = [];

    for (const header of headers) {
        const navigation = header.querySelector(".main-nav");
        if (!navigation) continue;
        let menuButton = header.querySelector(".menu-toggle");
        if (!menuButton) {
            menuButton = document.createElement("button");
            menuButton.className = "menu-toggle";
            menuButton.type = "button";
            menuButton.setAttribute("aria-expanded", "false");
            menuButton.setAttribute("aria-label", "Open navigation");
            menuButton.append(document.createElement("span"), document.createElement("span"));
            header.insertBefore(menuButton, navigation);
        }

        navigation.id = "main-nav";
        navigation.setAttribute("aria-label", "Main navigation");
        navigation.replaceChildren();

        for (const [href, label, className = ""] of links) {
            const link = document.createElement("a");
            link.href = href;
            link.textContent = label;
            if (className) link.className = className;
            if (href === activePage) link.setAttribute("aria-current", "page");
            navigation.append(link);
        }

        menuButton.setAttribute("aria-controls", navigation.id);
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-label", "Open navigation");
        navigations.push(navigation);
    }

    try {
        const response = await fetch("/api/me", { credentials: "same-origin" });
        if (!response.ok) throw new Error("Could not check the current session.");
        const { user } = await response.json();
        if (!user) return;

        for (const navigation of navigations) {
            const signIn = navigation.querySelector(".sign-in");
            if (!signIn) continue;
            const signOut = document.createElement("button");
            signOut.className = "sign-out-button";
            signOut.type = "button";
            signOut.textContent = "Sign out";
            if (signIn.hasAttribute("aria-current")) {
                signOut.setAttribute("aria-current", "page");
            }
            signOut.addEventListener("click", async () => {
                signOut.disabled = true;
                try {
                    let result = await fetch("/api/logout", {
                        method: "POST",
                        credentials: "same-origin",
                    });
                    if (result.status === 404) {
                        result = await fetch("/api/signout", {
                            method: "POST",
                            credentials: "same-origin",
                        });
                    }
                    if (!result.ok) throw new Error("Sign out failed. Please try again.");
                    sessionStorage.removeItem("cc-user");
                    location.assign("signin.html");
                } catch (error) {
                    signOut.disabled = false;
                    signOut.textContent = error.message || "Try again";
                }
            });
            signIn.replaceWith(signOut);
        }
    } catch (error) {
        console.error("Could not check the current session.", error);
    }
})();
