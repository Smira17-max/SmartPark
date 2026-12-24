
function smartParkLogout() {
    sessionStorage.removeItem("smartparkToken");
    sessionStorage.removeItem("smartparkEmail");

    sessionStorage.setItem(
        "smartparkFlash",
        "You have logged out successfully!"
    );

    window.location.replace("login.html");
}
