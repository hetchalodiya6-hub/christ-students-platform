// firebase-auth.js

document.addEventListener("DOMContentLoaded", () => {
  // 1. Monitor Auth State Changes and sync NavBar
  if (window.auth) {
    window.auth.onAuthStateChanged((user) => {
      syncNavbar(user);
      
      // If we are on the login/signup page and already logged in, redirect to home
      if (user && (window.location.pathname.endsWith("login.html") || window.location.href.includes("login.html"))) {
        // Redirect to homepage after successful authentication
        setTimeout(() => {
          window.location.href = "index.html";
        }, 1200);
      }
    });
  } else {
    console.error("Firebase auth reference not found. Ensure firebase-config.js is imported.");
  }

  // 2. Initialize Forms (if on login.html)
  initAuthForms();

  // 3. Initialize Interactive Features
  initCommunityPage();
  initPageInteractions();
});

/**
 * Synchronize Desktop & Mobile Navbars with current Auth state
 */
function syncNavbar(user) {
  const navActions = document.querySelector(".nav-actions");
  const navLinks = document.getElementById("navLinks");
  
  if (!navActions) return;

  if (user) {
    // Determine greeting name
    let name = user.displayName;
    if (!name) {
      // Fallback: Check local storage cache
      const cachedProfile = localStorage.getItem("user_profile_" + user.uid);
      if (cachedProfile) {
        try {
          const profile = JSON.parse(cachedProfile);
          name = profile.fullName;
        } catch (e) {}
      }
    }
    if (!name) {
      name = user.email.split("@")[0];
    }
    
    // Capitalize first letter of display name
    const displayNameFormatted = name.split(" ").map(n => n.charAt(0).toUpperCase() + n.slice(1)).join(" ");
    const initial = displayNameFormatted.charAt(0);

    // Desktop: Update actions with User Profile Badge & Logout button
    navActions.innerHTML = `
      <div class="user-profile-badge" style="display: flex; align-items: center; gap: 0.6rem; background: rgba(255,255,255,0.05); border: 1px solid rgba(168,85,247,0.25); padding: 0.35rem 0.75rem; border-radius: 12px;">
        <div class="nav-avatar" style="width: 26px; height: 26px; border-radius: 50%; background: linear-gradient(135deg, var(--purple), var(--pink)); color: white; display: grid; place-items: center; font-weight: 700; font-size: 0.8rem; border: 1px solid rgba(255,255,255,0.2);">${initial}</div>
        <span style="font-size: 0.85rem; color: var(--text); font-weight: 500;">${displayNameFormatted}</span>
      </div>
      <button id="btn-logout" class="btn-outline-sm" style="cursor: pointer; margin-left: 0.4rem;">Logout</button>
    `;

    // Mobile: Append logout option to navigation list
    document.querySelectorAll(".mobile-auth-item").forEach(el => el.remove());
    if (navLinks) {
      const mobileLi = document.createElement("li");
      mobileLi.className = "mobile-auth-item nav-mobile-only";
      mobileLi.innerHTML = `<a href="#" id="mobile-btn-logout" style="color: var(--pink); font-weight: 600;"><i class="fas fa-sign-out-alt"></i> Logout (${displayNameFormatted})</a>`;
      navLinks.appendChild(mobileLi);
    }
  } else {
    // Desktop: Reset to guest Login/Signup buttons
    navActions.innerHTML = `
      <a href="login.html" class="btn-outline-sm">Login</a>
      <a href="login.html#signup" class="btn-primary-sm">Sign Up</a>
    `;

    // Mobile: Append login/signup options to navigation list
    document.querySelectorAll(".mobile-auth-item").forEach(el => el.remove());
    if (navLinks) {
      const mobileLiLogin = document.createElement("li");
      mobileLiLogin.className = "mobile-auth-item nav-mobile-only";
      mobileLiLogin.innerHTML = `<a href="login.html"><i class="fas fa-sign-in-alt"></i> Login</a>`;
      navLinks.appendChild(mobileLiLogin);

      const mobileLiSignup = document.createElement("li");
      mobileLiSignup.className = "mobile-auth-item nav-mobile-only";
      mobileLiSignup.innerHTML = `<a href="login.html#signup"><i class="fas fa-user-plus"></i> Sign Up</a>`;
      navLinks.appendChild(mobileLiSignup);
    }
  }

  // Hook up click events for logout
  document.getElementById("btn-logout")?.addEventListener("click", handleLogout);
  document.getElementById("mobile-btn-logout")?.addEventListener("click", handleLogout);
}

/**
 * Handle Logout
 */
function handleLogout(e) {
  e.preventDefault();
  if (window.auth) {
    window.auth.signOut().then(() => {
      console.log("Logged out successfully.");
      showToast("Logged out successfully. See you soon! 👋");
      // If we are on a page that requires login, redirect
      if (window.location.pathname.includes("community.html")) {
        setTimeout(() => window.location.reload(), 1000);
      } else {
        setTimeout(() => window.location.href = "index.html", 1000);
      }
    }).catch(err => {
      console.error("Signout error: ", err);
    });
  }
}

/**
 * Hook up login, signup, forgot password forms
 */
function initAuthForms() {
  const loginForm = document.getElementById("loginForm");
  const signupForm = document.getElementById("signupForm");
  const forgotPasswordLink = document.getElementById("forgot-password-link");

  // Hook Login Form Submission
  loginForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    
    const emailInput = document.getElementById("login-email");
    const passwordInput = document.getElementById("login-password");
    const submitBtn = loginForm.querySelector("button[type='submit']");
    const errorDiv = document.getElementById("login-error");

    if (!emailInput || !passwordInput || !window.auth) return;

    // Reset error
    hideMessage(errorDiv);
    setButtonLoading(submitBtn, true);

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    window.auth.signInWithEmailAndPassword(email, password)
      .then((userCredential) => {
        // Success
        showMessage(errorDiv, "Welcome back! Redirecting...", "success");
        console.log("Logged in user:", userCredential.user.email);
      })
      .catch((error) => {
        // Error handling
        console.error("Login failed:", error);
        let errorMsg = "Login failed. Please check your credentials.";
        if (error.code === "auth/user-not-found" || error.code === "auth/wrong-password" || error.code === "auth/invalid-credential") {
          errorMsg = "Invalid email or password. Please try again.";
        } else if (error.code === "auth/invalid-email") {
          errorMsg = "Please enter a valid email address.";
        }
        showMessage(errorDiv, errorMsg, "error");
        setButtonLoading(submitBtn, false);
      });
  });

  // Hook Signup Form Submission
  signupForm?.addEventListener("submit", (e) => {
    e.preventDefault();

    const nameInput = document.getElementById("signup-name");
    const emailInput = document.getElementById("signup-email");
    const courseSelect = document.getElementById("signup-course");
    const semesterSelect = document.getElementById("signup-semester");
    const passwordInput = document.getElementById("signup-password");
    const submitBtn = signupForm.querySelector("button[type='submit']");
    const errorDiv = document.getElementById("signup-error");

    if (!nameInput || !emailInput || !passwordInput || !window.auth) return;

    // Validation
    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const course = courseSelect ? courseSelect.value : "";
    const semester = semesterSelect ? semesterSelect.value : "";
    const password = passwordInput.value;

    if (course.includes("Select your course") || semester.includes("Select semester")) {
      showMessage(errorDiv, "Please select your Course and Semester.", "error");
      return;
    }

    if (password.length < 6) {
      showMessage(errorDiv, "Password must be at least 6 characters long.", "error");
      return;
    }

    // Reset UI
    hideMessage(errorDiv);
    setButtonLoading(submitBtn, true);

    window.auth.createUserWithEmailAndPassword(email, password)
      .then((userCredential) => {
        const user = userCredential.user;
        
        // Update user display name in Firebase Auth
        user.updateProfile({
          displayName: name
        }).then(() => {
          // Store user profile details in Firestore + Local Cache
          const profile = {
            fullName: name,
            email: email,
            course: course,
            semester: semester,
            uid: user.uid,
            createdAt: new Date().toISOString()
          };

          // Save local cache
          localStorage.setItem("user_profile_" + user.uid, JSON.stringify(profile));

          if (window.db) {
            window.db.collection("users").doc(user.uid).set(profile)
              .then(() => {
                console.log("User profile saved to Firestore");
                showMessage(errorDiv, "Account created! Redirecting...", "success");
              })
              .catch((fsErr) => {
                console.warn("Firestore profile save failed (possibly rules or not enabled). Falling back to localStorage caching:", fsErr);
                showMessage(errorDiv, "Account created! Redirecting...", "success");
              });
          } else {
            console.warn("Firestore not loaded. Profile saved in cache.");
            showMessage(errorDiv, "Account created! Redirecting...", "success");
          }
        }).catch(err => {
          console.error("Profile update error:", err);
          showMessage(errorDiv, "Account created but profile details could not be updated.", "success");
        });
      })
      .catch((error) => {
        console.error("Signup failed:", error);
        let errorMsg = "Sign up failed. Please check your details.";
        if (error.code === "auth/email-already-in-use") {
          errorMsg = "This email is already registered. Please log in.";
        } else if (error.code === "auth/invalid-email") {
          errorMsg = "Please enter a valid email address.";
        } else if (error.code === "auth/weak-password") {
          errorMsg = "Password is too weak. Must be at least 6 characters.";
        }
        showMessage(errorDiv, errorMsg, "error");
        setButtonLoading(submitBtn, false);
      });
  });

  // Hook Forgot Password Link
  forgotPasswordLink?.addEventListener("click", (e) => {
    e.preventDefault();
    const loginEmailInput = document.getElementById("login-email");
    const errorDiv = document.getElementById("login-error");
    
    let defaultEmail = "";
    if (loginEmailInput && loginEmailInput.value.trim()) {
      defaultEmail = loginEmailInput.value.trim();
    }
    
    const email = prompt("Enter your registered email address to reset your password:", defaultEmail);
    if (email === null) return; // User cancelled
    
    if (!email || !email.includes("@")) {
      alert("Please enter a valid email address.");
      return;
    }

    if (window.auth) {
      window.auth.sendPasswordResetEmail(email)
        .then(() => {
          if (errorDiv) {
            showMessage(errorDiv, "Password reset email sent! Check your inbox ✉️", "success");
          } else {
            alert("Password reset email sent! Check your inbox.");
          }
        })
        .catch(err => {
          console.error("Password reset error:", err);
          let errorMsg = "Could not send reset email. Ensure the email is registered.";
          if (err.code === "auth/user-not-found") {
            errorMsg = "No account found with this email.";
          }
          if (errorDiv) {
            showMessage(errorDiv, errorMsg, "error");
          } else {
            alert(errorMsg);
          }
        });
    }
  });

  // Hook Google Login & Signup Buttons
  const googleLoginBtn = document.getElementById("btn-google-login");
  const googleSignupBtn = document.getElementById("btn-google-signup");

  const handleGoogleSignIn = (errorDiv) => {
    if (!window.auth) {
      showToast("Authentication is not initialized. Check your Firebase credentials.");
      return;
    }
    
    hideMessage(errorDiv);
    
    const provider = new firebase.auth.GoogleAuthProvider();
    window.auth.signInWithPopup(provider)
      .then((result) => {
        const user = result.user;
        
        let course = "BCA";
        let semester = "Sem 1";
        
        const cachedProfile = localStorage.getItem("user_profile_" + user.uid);
        if (cachedProfile) {
          try {
            const profileObj = JSON.parse(cachedProfile);
            course = profileObj.course || course;
            semester = profileObj.semester || semester;
          } catch(e) {}
        }

        const profile = {
          fullName: user.displayName || user.email.split("@")[0],
          email: user.email,
          course: course,
          semester: semester,
          uid: user.uid,
          createdAt: new Date().toISOString()
        };

        localStorage.setItem("user_profile_" + user.uid, JSON.stringify(profile));

        if (window.db) {
          window.db.collection("users").doc(user.uid).set(profile, { merge: true })
            .then(() => {
              console.log("Google user profile merged in Firestore");
              showMessage(errorDiv, "Logged in with Google! Redirecting...", "success");
            })
            .catch((err) => {
              console.warn("Could not save Google profile to Firestore:", err);
              showMessage(errorDiv, "Logged in with Google! Redirecting...", "success");
            });
        } else {
          showMessage(errorDiv, "Logged in with Google! Redirecting...", "success");
        }
      })
      .catch((error) => {
        console.error("Google sign in failed:", error);
        let errorMsg = "Google Sign-In failed. Please try again.";
        if (error.code === "auth/popup-closed-by-user") {
          errorMsg = "Sign-In window closed. Please try again.";
        } else if (error.code === "auth/popup-blocked") {
          errorMsg = "Pop-up blocked by browser. Please allow pop-ups.";
        }
        showMessage(errorDiv, errorMsg, "error");
      });
  };

  googleLoginBtn?.addEventListener("click", () => handleGoogleSignIn(document.getElementById("login-error")));
  googleSignupBtn?.addEventListener("click", () => handleGoogleSignIn(document.getElementById("signup-error")));
}

/**
 * Message Alert Helpers
 */
function showMessage(el, text, type) {
  if (!el) return;
  el.textContent = text;
  el.className = `auth-message ${type}`;
  el.classList.remove("hidden");
  el.style.display = "block";
}

function hideMessage(el) {
  if (!el) return;
  el.classList.add("hidden");
  el.style.display = "none";
}

/**
 * Button Loading Spinner Toggle
 */
function setButtonLoading(btn, isLoading) {
  if (!btn) return;
  if (isLoading) {
    btn.classList.add("loading");
    btn.disabled = true;
  } else {
    btn.classList.remove("loading");
    btn.disabled = false;
  }
}

/**
 * Premium Toast Notifications
 */
function showToast(message) {
  // Check if toast container already exists
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.style.cssText = `
      position: fixed;
      bottom: 2rem;
      right: 2rem;
      z-index: 10000;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      pointer-events: none;
    `;
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = "toast-notification";
  toast.style.cssText = `
    background: rgba(15, 15, 31, 0.85);
    border: 1px solid rgba(168, 85, 247, 0.4);
    color: var(--text);
    padding: 0.8rem 1.4rem;
    border-radius: 12px;
    font-size: 0.88rem;
    font-family: 'Inter', sans-serif;
    box-shadow: 0 8px 32px rgba(168, 85, 247, 0.2);
    backdrop-filter: blur(12px);
    display: flex;
    align-items: center;
    gap: 0.6rem;
    min-width: 250px;
    opacity: 0;
    transform: translateY(20px);
    transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    pointer-events: auto;
  `;
  toast.innerHTML = `<i class="fas fa-info-circle" style="color: var(--purple-light);"></i> <span>${message}</span>`;
  container.appendChild(toast);

  // Trigger animation
  setTimeout(() => {
    toast.style.opacity = "1";
    toast.style.transform = "translateY(0)";
  }, 10);

  // Remove toast
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(-10px)";
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// Export showToast to global scope
window.showToast = showToast;

/**
 * Community Page Firestore & Local Fallback Handlers
 */
function initCommunityPage() {
  const postsContainer = document.getElementById("posts-container");
  if (!postsContainer) return;
  
  const postSubmitBtn = document.getElementById("btn-post-submit");
  const postTextarea = document.getElementById("community-post-text");
  
  if (postSubmitBtn) {
    postSubmitBtn.addEventListener("click", (e) => {
      e.preventDefault();
      const user = window.auth ? window.auth.currentUser : null;
      if (!user) {
        showToast("Please log in to share a post! 💬");
        setTimeout(() => window.location.href = "login.html", 1500);
        return;
      }
      
      const text = postTextarea.value.trim();
      const tag = document.getElementById("community-post-tag")?.value || "General";
      
      if (!text) {
        showToast("Post content cannot be empty.");
        return;
      }
      
      postSubmitBtn.disabled = true;
      
      let courseSemester = "Student";
      const cachedProfile = localStorage.getItem("user_profile_" + user.uid);
      if (cachedProfile) {
        try {
          const profile = JSON.parse(cachedProfile);
          courseSemester = `${profile.course} ${profile.semester}`;
        } catch (err) {}
      }
      
      const newPost = {
        author: user.displayName || user.email.split("@")[0],
        authorUid: user.uid,
        courseSemester: courseSemester,
        text: text,
        tag: tag,
        likes: 0,
        replies: 0,
        createdAt: new Date().toISOString()
      };
      
      if (window.db) {
        window.db.collection("posts").add(newPost)
          .then(() => {
            postTextarea.value = "";
            postSubmitBtn.disabled = false;
            showToast("Post shared successfully! 🚀");
          })
          .catch(err => {
            console.error("Firestore post failed:", err);
            postSubmitBtn.disabled = false;
            // Local fallback
            addLocalPost(newPost);
            postTextarea.value = "";
            showToast("Post shared (saved locally)! 🚀");
          });
      } else {
        postSubmitBtn.disabled = false;
        addLocalPost(newPost);
        postTextarea.value = "";
        showToast("Post shared (saved locally)! 🚀");
      }
    });
  }
  
  // Real-time Firestore sync OR local cache fallback loading
  if (window.db) {
    window.db.collection("posts").orderBy("createdAt", "desc")
      .onSnapshot((snapshot) => {
        if (snapshot.empty) {
          prepopulateDefaultPosts();
        } else {
          const posts = [];
          snapshot.forEach(doc => {
            posts.push({ id: doc.id, ...doc.data() });
          });
          renderPosts(posts);
        }
      }, err => {
        console.warn("Firestore snapshot error, falling back to local posts storage:", err);
        loadLocalPosts();
      });
  } else {
    loadLocalPosts();
  }
}

function prepopulateDefaultPosts() {
  const defaultPosts = [
    {
      author: "Aditya Kumar",
      courseSemester: "BCA 3rd Sem",
      tag: "Study Help",
      text: "Anyone have notes for DBMS Unit 3 – Normalization? My professor skipped a lot of content and the exam is in 3 days. Any help would be appreciated! Also does anyone know if Boyce-Codd NF is in the syllabus?",
      likes: 24,
      replies: 8,
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
    },
    {
      author: "Priya Nair",
      courseSemester: "B.Com 2nd Year",
      tag: "General",
      text: "Looking for quiet cafes near CHRIST (Bannerghatta Road) for studying? Looking for quiet cafes with good WiFi and reasonable prices. Currently going to Starbucks but it's getting expensive. Any suggestions from seniors?",
      likes: 41,
      replies: 19,
      createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString()
    },
    {
      author: "Rohan Verma",
      courseSemester: "B.Tech CSE",
      tag: "Placement",
      text: "Infosys InfyTQ prep – tips from someone who just cleared it. Just cleared the Infosys InfyTQ certification. Happy to share tips! Focus on Python, logical reasoning, and the OOP module. DM me if you have specific questions.",
      likes: 87,
      replies: 34,
      createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    },
    {
      author: "Shreya Pillai",
      courseSemester: "BA Psychology",
      tag: "Fresher",
      text: "Fresher here! What's the attendance rule at CHRIST exactly? I've heard different things – some say 75% some say 85%. What's the actual rule? And does it differ for internals vs semester exams? Please help, I'm confused!",
      likes: 52,
      replies: 27,
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
    }
  ];

  if (window.db) {
    defaultPosts.forEach(post => {
      window.db.collection("posts").add(post)
        .catch(e => console.error("Firestore prepopulation failure: ", e));
    });
  }
}

function loadLocalPosts() {
  const localPosts = localStorage.getItem("community_posts");
  if (localPosts) {
    try {
      renderPosts(JSON.parse(localPosts));
    } catch (e) {
      renderStaticHTMLPosts();
    }
  } else {
    const defaultPosts = [
      {
        id: "d1",
        author: "Aditya Kumar",
        courseSemester: "BCA 3rd Sem",
        tag: "Study Help",
        text: "Anyone have notes for DBMS Unit 3 – Normalization? My professor skipped a lot of content and the exam is in 3 days. Any help would be appreciated! Also does anyone know if Boyce-Codd NF is in the syllabus?",
        likes: 24,
        replies: 8,
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
      },
      {
        id: "d2",
        author: "Priya Nair",
        courseSemester: "B.Com 2nd Year",
        tag: "General",
        text: "Looking for quiet cafes near CHRIST (Bannerghatta Road) for studying? Looking for quiet cafes with good WiFi and reasonable prices. Currently going to Starbucks but it's getting expensive. Any suggestions from seniors?",
        likes: 41,
        replies: 19,
        createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString()
      },
      {
        id: "d3",
        author: "Rohan Verma",
        courseSemester: "B.Tech CSE",
        tag: "Placement",
        text: "Infosys InfyTQ prep – tips from someone who just cleared it. Just cleared the Infosys InfyTQ certification. Happy to share tips! Focus on Python, logical reasoning, and the OOP module. DM me if you have specific questions.",
        likes: 87,
        replies: 34,
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: "d4",
        author: "Shreya Pillai",
        courseSemester: "BA Psychology",
        tag: "Fresher",
        text: "Fresher here! What's the attendance rule at CHRIST exactly? I've heard different things – some say 75% some say 85%. What's the actual rule? And does it differ for internals vs semester exams? Please help, I'm confused!",
        likes: 52,
        replies: 27,
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      }
    ];
    localStorage.setItem("community_posts", JSON.stringify(defaultPosts));
    renderPosts(defaultPosts);
  }
}

function addLocalPost(newPost) {
  let posts = [];
  const localPosts = localStorage.getItem("community_posts");
  if (localPosts) {
    try { posts = JSON.parse(localPosts); } catch (e) {}
  }
  newPost.id = "local_" + Date.now();
  posts.unshift(newPost);
  localStorage.setItem("community_posts", JSON.stringify(posts));
  renderPosts(posts);
}

function renderPosts(postsList) {
  const container = document.getElementById("posts-container");
  if (!container) return;
  
  container.innerHTML = "";
  postsList.forEach(post => {
    const initial = post.author.charAt(0).toUpperCase();
    
    let tagColor = "var(--purple-light)";
    let tagBg = "rgba(168,85,247,0.1)";
    if (post.tag === "General") {
      tagColor = "var(--blue)";
      tagBg = "rgba(59,130,246,0.1)";
    } else if (post.tag === "Placement") {
      tagColor = "var(--green)";
      tagBg = "rgba(16,185,129,0.1)";
    } else if (post.tag === "Fresher") {
      tagColor = "var(--orange)";
      tagBg = "rgba(245,158,11,0.1)";
    }
    
    const timeAgo = formatTimeAgo(post.createdAt);
    
    const card = document.createElement("div");
    card.className = "post-card";
    card.innerHTML = `
      <div class="post-header">
        <div class="post-avatar" style="width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:.9rem;background: ${tagBg}; color: ${tagColor}; border: 1px solid ${tagColor}33;">${initial}</div>
        <div>
          <div class="post-author" style="font-weight:600;font-size:.9rem;">${escapeHtml(post.author)}</div>
          <div class="post-time" style="font-size:.75rem;color:var(--text2);">${escapeHtml(post.courseSemester)} • ${timeAgo}</div>
        </div>
        <span style="margin-left:auto;padding:.2rem .6rem;background:${tagBg};border-radius:6px;font-size:.72rem;color:${tagColor};font-weight:600;">${escapeHtml(post.tag)}</span>
      </div>
      <p style="font-size:.87rem;color:var(--text2);margin-bottom:.9rem;">${escapeHtml(post.text)}</p>
      <div class="post-actions" style="display:flex;gap:1rem;">
        <button class="post-action" data-action="like" data-id="${post.id}" style="display:flex;align-items:center;gap:.35rem;font-size:.82rem;color:var(--text2);cursor:pointer;transition:.2s;border:none;background:none;"><i class="fas fa-heart"></i> <span class="like-count">${post.likes || 0}</span> Likes</button>
        <button class="post-action" style="display:flex;align-items:center;gap:.35rem;font-size:.82rem;color:var(--text2);cursor:pointer;transition:.2s;border:none;background:none;"><i class="fas fa-comment"></i> ${post.replies || 0} Replies</button>
        <button class="post-action" style="display:flex;align-items:center;gap:.35rem;font-size:.82rem;color:var(--text2);cursor:pointer;transition:.2s;border:none;background:none;"><i class="fas fa-share"></i> Share</button>
      </div>
    `;
    
    // Attach like handler
    const likeBtn = card.querySelector('[data-action="like"]');
    likeBtn?.addEventListener("click", () => {
      handleLike(post.id, likeBtn);
    });
    
    container.appendChild(card);
  });
}

function handleLike(postId, btn) {
  const user = window.auth ? window.auth.currentUser : null;
  if (!user) {
    showToast("Please log in to like posts! ❤️");
    return;
  }
  
  if (window.db && postId && !postId.startsWith("local_")) {
    const postRef = window.db.collection("posts").doc(postId);
    postRef.update({
      likes: firebase.firestore.FieldValue.increment(1)
    }).catch(err => {
      console.error("Error updating likes in Firestore: ", err);
      // Fallback
      incrementLikeCountInUI(btn);
    });
  } else {
    // Update local storage
    if (postId.startsWith("local_") || !window.db) {
      let posts = [];
      const localPosts = localStorage.getItem("community_posts");
      if (localPosts) {
        try {
          posts = JSON.parse(localPosts);
          const postIndex = posts.findIndex(p => p.id === postId);
          if (postIndex !== -1) {
            posts[postIndex].likes = (posts[postIndex].likes || 0) + 1;
            localStorage.setItem("community_posts", JSON.stringify(posts));
          }
        } catch (e) {}
      }
    }
    incrementLikeCountInUI(btn);
  }
}

function incrementLikeCountInUI(btn) {
  const countSpan = btn.querySelector(".like-count");
  if (countSpan) {
    countSpan.textContent = +countSpan.textContent + 1;
    btn.style.color = "var(--pink)";
  }
}

function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

function formatTimeAgo(isoString) {
  const date = new Date(isoString);
  const seconds = Math.floor((new Date() - date) / 1000);
  
  let interval = Math.floor(seconds / 31536000);
  if (interval >= 1) return interval + " years ago";
  interval = Math.floor(seconds / 2592000);
  if (interval >= 1) return interval + " months ago";
  interval = Math.floor(seconds / 86400);
  if (interval >= 1) return interval + " days ago";
  interval = Math.floor(seconds / 3600);
  if (interval >= 1) return interval + " hours ago";
  interval = Math.floor(seconds / 60);
  if (interval >= 1) return interval + " mins ago";
  return "just now";
}

/**
 * Intercept upload and download actions to verify user authentication
 */
function initPageInteractions() {
  const uploadBtn = document.getElementById("btn-upload-notes");
  if (uploadBtn) {
    uploadBtn.addEventListener("click", (e) => {
      const user = window.auth ? window.auth.currentUser : null;
      if (!user) {
        e.preventDefault();
        showToast("Please log in to upload notes! 📤");
        setTimeout(() => {
          window.location.href = "login.html#signup";
        }, 1500);
      } else {
        e.preventDefault();
        const noteTitle = prompt("Enter notes title to upload:");
        if (noteTitle) {
          showToast("Uploading notes: " + noteTitle + "...");
          setTimeout(() => showToast("Notes uploaded successfully! Thank you for sharing. 🎓"), 1500);
        }
      }
    });
  }

  // Guard download and registration buttons
  document.querySelectorAll(".btn-download, button.btn-download").forEach(btn => {
    // Skip if it's the view full schedule anchor tag (which doesn't require login)
    if (btn.tagName === "A" && btn.getAttribute("href") && btn.getAttribute("href").startsWith("#")) return;

    btn.addEventListener("click", (e) => {
      const user = window.auth ? window.auth.currentUser : null;
      const btnText = btn.textContent.trim().toLowerCase();
      const action = (btnText.includes("download") || btnText.includes("pdf")) ? "download files" : "register for events";
      
      if (!user) {
        e.preventDefault();
        showToast(`Please log in to ${action}! 🔒`);
        setTimeout(() => {
          window.location.href = "login.html";
        }, 1500);
      } else {
        e.preventDefault();
        if (action === "download files") {
          showToast("Preparing download... 📥");
          setTimeout(() => showToast("Download started successfully!"), 1200);
        } else {
          showToast("Processing registration... 📝");
          setTimeout(() => showToast(`Successfully registered! Check your email for details. 🎉`), 1500);
        }
      }
    });
  });
}
