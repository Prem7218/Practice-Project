const signupTab = document.getElementById("signup-tab");
const loginTab = document.getElementById("login-tab");
const signupForm = document.getElementById("signup-form");
const loginForm = document.getElementById("login-form");

function showForm(activeTab, inactiveTab, activeForm, inactiveForm) {
  activeTab.classList.add("active");
  activeTab.setAttribute("aria-selected", "true");
  inactiveTab.classList.remove("active");
  inactiveTab.setAttribute("aria-selected", "false");
  activeForm.classList.add("active");
  inactiveForm.classList.remove("active");
}

signupTab.addEventListener("click", () => {
  showForm(signupTab, loginTab, signupForm, loginForm);
});

loginTab.addEventListener("click", () => {
  showForm(loginTab, signupTab, loginForm, signupForm);
});

signupForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(signupForm);

  const resp = await fetch("/signUp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.fromEntries(formData.entries())),
  });

  if (resp.ok) {
    alert("SignUp Successfull!");
    window.location.href = '/chat/chatWindow';
  }
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(loginForm);

  const resp = await fetch("/signin", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(Object.fromEntries(formData.entries())),
  });

  if (resp.ok) {
    alert("SignIn Successfull!");
    window.location.href = '/chat/chatWindow';
  }
});
