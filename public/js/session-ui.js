(async () => {
    const headers = document.querySelectorAll(".site-header");
    if (!headers.length) return;

    try {
        const response = await fetch("/api/me", { credentials: "same-origin" });
        if (!response.ok) return;

        const { user } = await response.json();
        if (!user) return;

        for (const header of headers) {
            header.querySelectorAll(".sign-in").forEach((link) => link.remove());
            const brand = header.querySelector(".brand");
            if (!brand) continue;

            const controls = document.createElement("div");
            controls.className = "session-controls";

            const avatar = document.createElement("span");
            avatar.className = "session-avatar";
            avatar.setAttribute("aria-label", `${user.displayName}'s profile`);
            avatar.title = user.displayName;

            if (user.profileImage) {
                const image = document.createElement("img");
                image.src = user.profileImage;
                image.alt = "";
                avatar.append(image);
            } else {
                avatar.textContent = (user.displayName || "M")
                    .trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
            }

            const signOut = document.createElement("button");
            signOut.className = "sign-out-button";
            signOut.type = "button";
            signOut.textContent = "Sign out";
            signOut.addEventListener("click", async () => {
                signOut.disabled = true;
                try {
                    let result = await fetch("/api/logout", {
                        method: "POST",
                        credentials: "same-origin",
                    });
                    // Older running instances may still expose the original route.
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

            const inbox = document.createElement("a");
            inbox.className = "inbox-link";
            inbox.href = "inbox.html";
            inbox.textContent = "Inbox";
            controls.append(avatar, signOut);
            header.insertBefore(controls, brand);

            const navigation = header.querySelector(".main-nav");
            if (navigation) {
                navigation.insertBefore(inbox, navigation.querySelector(".button"));
            }
        }
    } catch {
        // Keep public navigation available if the session endpoint is offline.
    }
})();
