# ConnectHub — Social Media Platform

A full-stack social media platform built with Express.js, Node.js, MongoDB, and Vanilla JavaScript.

## ✨ Features

- **Authentication**: Register, Login, Logout, JWT tokens, Forgot Password
- **User Profiles**: Profile/cover photo upload, bio, location, website
- **Posts**: Create, edit, delete with text and up to 4 images
- **Comments**: Nested replies, edit, delete
- **Likes**: Like/unlike posts with animated feedback
- **Follow System**: Follow/unfollow, followers/following lists, suggested users
- **Home Feed**: Posts from followed users with infinite scroll
- **Trending**: Most liked posts from the past week
- **Search**: Search users and posts with debounced input
- **Notifications**: Like, comment, follow, and reply notifications
- **Admin Panel**: Dashboard stats, user/post/comment management
- **Dark/Light Mode**: Theme toggle with persisted preference
- **Responsive**: Desktop sidebar, mobile bottom navigation
- **Security**: JWT auth, bcrypt, rate limiting, XSS protection, Helmet

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Auth | JWT, bcrypt |
| Security | Helmet, express-rate-limit, XSS sanitization |
| Upload | Multer |

## 📁 Project Structure

```
connecthub/
├── server/
│   ├── config/db.js          # MongoDB connection
│   ├── controllers/          # Route handlers
│   ├── middleware/            # Auth, upload, rate limiting, validation
│   ├── models/               # Mongoose schemas
│   ├── routes/               # API route definitions
│   └── server.js             # Express app entry point
├── client/
│   ├── css/                  # Modular stylesheets
│   ├── js/                   # Frontend modules
│   ├── index.html            # Auth page
│   ├── home.html             # Feed page
│   ├── profile.html          # Profile page
│   ├── search.html           # Search page
│   ├── notifications.html    # Notifications page
│   ├── settings.html         # Settings page
│   └── admin.html            # Admin panel
├── uploads/                  # Uploaded images
├── package.json
├── .env
└── .env.example
```

## 🚀 Installation

### Prerequisites

- **Node.js** v16+ installed
- **MongoDB** running locally or a MongoDB Atlas connection string

### Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd connecthub
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your MongoDB URI and JWT secret
   ```

4. **Start the server**
   ```bash
   npm start
   ```

5. **Open in browser**
   ```
   http://localhost:5000
   ```

## 🔑 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `5000` |
| `NODE_ENV` | Environment | `development` |
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017/connecthub` |
| `JWT_SECRET` | JWT signing secret | (change in production!) |
| `JWT_EXPIRE` | Token expiration | `7d` |
| `MAX_FILE_SIZE` | Max upload size in bytes | `5242880` (5MB) |

## 📡 API Endpoints

### Authentication
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/forgot-password` | Request password reset |
| POST | `/api/auth/reset-password/:token` | Reset password |

### Users
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/users/:username` | Get profile |
| PUT | `/api/users/profile` | Update profile |
| PUT | `/api/users/profile-pic` | Upload profile pic |
| PUT | `/api/users/cover-photo` | Upload cover photo |
| POST | `/api/users/:id/follow` | Follow/Unfollow |
| GET | `/api/users/:id/followers` | Get followers |
| GET | `/api/users/:id/following` | Get following |
| GET | `/api/users/suggested` | Suggested users |
| GET | `/api/users/search?q=` | Search users |

### Posts
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/posts` | Create post |
| GET | `/api/posts/feed` | Get feed |
| GET | `/api/posts/trending` | Trending posts |
| GET | `/api/posts/:id` | Get post |
| PUT | `/api/posts/:id` | Edit post |
| DELETE | `/api/posts/:id` | Delete post |
| POST | `/api/posts/:id/like` | Like/Unlike |
| GET | `/api/posts/:id/likes` | Get likers |
| POST | `/api/posts/:id/share` | Share post |
| GET | `/api/posts/search?q=` | Search posts |

### Comments
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/comments/:postId` | Add comment |
| GET | `/api/comments/:postId` | Get comments |
| PUT | `/api/comments/:id` | Edit comment |
| DELETE | `/api/comments/:id` | Delete comment |
| POST | `/api/comments/:id/reply` | Add reply |
| GET | `/api/comments/:id/replies` | Get replies |

### Notifications
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/notifications` | Get notifications |
| PUT | `/api/notifications/read-all` | Mark all read |
| PUT | `/api/notifications/:id/read` | Mark one read |
| GET | `/api/notifications/unread-count` | Unread count |

### Admin
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/admin/stats` | Dashboard stats |
| GET | `/api/admin/users` | List users |
| DELETE | `/api/admin/users/:id` | Delete user |
| PUT | `/api/admin/users/:id/role` | Change role |
| GET | `/api/admin/posts` | List posts |
| DELETE | `/api/admin/posts/:id` | Delete post |
| GET | `/api/admin/comments` | List comments |
| DELETE | `/api/admin/comments/:id` | Delete comment |

## 🔒 Making a User Admin

Connect to your MongoDB and run:
```javascript
db.users.updateOne({ username: "yourusername" }, { $set: { role: "admin" } })
```

## 📄 License

MIT License — free to use, modify, and distribute.
