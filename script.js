// Initialize Supabase (replace with your Project URL and Anon Key)
const supabaseUrl = 'YOUR_SUPABASE_URL'; // e.g., https://xyz.supabase.co
const supabaseKey = 'YOUR_ANON_KEY';
const supabase = Supabase.createClient(supabaseUrl, supabaseKey);

// Mobile menu toggle
document.querySelector('.menu-toggle').addEventListener('click', () => {
  document.querySelector('.nav-links').classList.toggle('active');
});

// Authentication (login.html)
const authForm = document.getElementById('auth-form');
if (authForm) {
  const signupBtn = document.getElementById('signup-btn');
  const loginBtn = document.getElementById('login-btn');
  const authMessage = document.getElementById('auth-message');

  signupBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    try {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      authMessage.textContent = 'Sign-up successful! Check your email to confirm, then login.';
    } catch (error) {
      authMessage.textContent = error.message;
    }
  });

  loginBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      authMessage.textContent = 'Login successful! Redirecting...';
      setTimeout(() => window.location.href = 'tree.html', 2000);
    } catch (error) {
      authMessage.textContent = error.message;
    }
  });
}

// Add family member and display tree (tree.html)
const addMemberForm = document.getElementById('add-member-form');
const treeDisplay = document.getElementById('tree-display');

if (addMemberForm) {
  // Check if user is logged in
  supabase.auth.getSession().then(({ data: { session } }) => {
    if (!session) {
      window.location.href = 'login.html';
      return;
    }
    const userId = session.user.id;

    // Add family member
    addMemberForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const memberData = {
        userId,
        fullName: document.getElementById('full-name').value,
        birthDate: document.getElementById('birth-date').value,
        birthPlace: document.getElementById('birth-place').value,
        currentCity: document.getElementById('current-city').value,
        relationship: document.getElementById('relationship').value,
        fatherVillage: document.getElementById('father-village').value,
        motherVillage: document.getElementById('mother-village').value,
        parentId: document.getElementById('parent-id').value || null,
        createdAt: new Date().toISOString()
      };

      // Handle profile picture upload
      let profilePicUrl = 'images/default.jpg';
      const profilePic = document.getElementById('profile-pic').files[0];
      if (profilePic) {
        const fileName = `${userId}/${Date.now()}_${profilePic.name}`;
        const { error: uploadError } = await supabase.storage
          .from('profiles')
          .upload(fileName, profilePic);
        if (uploadError) {
          console.error(uploadError);
          return;
        }
        profilePicUrl = `${supabaseUrl}/storage/v1/object/public/profiles/${fileName}`;
      }
      memberData.profilePicUrl = profilePicUrl;

      // Save to Supabase
      const { error } = await supabase.from('familyMembers').insert([memberData]);
      if (error) {
        console.error(error);
        return;
      }
      addMemberForm.reset();
      displayTree(userId);
    });

    // Display family tree
    async function displayTree(userId) {
      treeDisplay.innerHTML = '';
      const { data, error } = await supabase
        .from('familyMembers')
        .select('*')
        .eq('userId', userId);
      if (error) {
        console.error(error);
        return;
      }

      data.forEach(member => {
        const node = document.createElement('div');
        node.className = 'tree-node';
        node.innerHTML = `
          <img src="${member.profilePicUrl}" alt="${member.fullName}'s profile picture">
          <h3>${member.fullName}</h3>
          <p>ID: ${member.id}</p>
          <p>Born: ${member.birthDate} in ${member.birthPlace}</p>
          <p>Current City: ${member.currentCity}</p>
          <p>Relationship: ${member.relationship}</p>
          <p>Father's Village: ${member.fatherVillage}</p>
          <p>Mother's Village: ${member.motherVillage}</p>
          ${member.parentId ? `<p>Parent ID: ${member.parentId}</p>` : ''}
        `;
        treeDisplay.appendChild(node);
      });
    }
    displayTree(userId);
  });
}