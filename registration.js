// In your registration form submission handler
const educationLevel = document.getElementById('education-level').value;
const educationField = document.getElementById('education-field').value;
const avatarFile = document.getElementById('avatar-upload').files[0];

let avatarUrl = 'default-avatar.png';
if (avatarFile) {
    // In a real app, you would upload this to a server
    avatarUrl = URL.createObjectURL(avatarFile);
}

const user = {
    name: fullName,
    email: email,
    password: password,
    educationLevel: educationLevel,
    educationField: educationField,
    education: `${educationLevel} in ${educationField}`,
    avatar: avatarUrl
};

localStorage.setItem('currentUser', JSON.stringify(user));