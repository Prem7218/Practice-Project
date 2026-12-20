
const form = document.getElementById("form");

const newPass = document.getElementById("new-password");
const conPass = document.getElementById("confirm-password");
const email = document.getElementById("email");
const p = document.getElementById("output");

const id = window.location.pathname.split("/").pop();

const host = "https://13.233.201.98";

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  try {
    if (newPass.value !== conPass.value) {
      alert("Both password didn't match");
      return;
    }

    const mail = await axios.put(`${host}/update/${id}`, {
      updatedPassword: newPass.value,
      email: email.value,
    });

    p.textContent = mail.data.message;

    if (!mail.data.status) {
      p.style.color = "red";
      return;
    }

    p.style.color = "green";

    alert("Password Updated Successfully!");
    window.location.href = `${host}`;
  } catch (error) {
    console.log(error);

    p.textContent = error.response?.data?.message || error.message;

    p.style.color = "red";
  }
});
