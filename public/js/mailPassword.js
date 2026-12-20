const form = document.getElementById("forgetForm");
const send = document.getElementById("submitBtn");
const message = document.getElementById("message");

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value.trim();

  try {
    send.disabled = true;
    send.textContent = "Sending...";

    message.textContent = "";

    await axios.post("/mail", { email });

    message.textContent = "Check your email for the password reset link!";
    message.style.color = "green";

    send.textContent = "Send Mail";
    form.reset();
  } catch (error) {
    message.textContent = error.message;
    message.style.color = "red";
  } finally {
    send.disabled = false;
    send.textContent = "Send Mail";
  }
});
