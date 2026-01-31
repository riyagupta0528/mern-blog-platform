# Blog MERN Stack Application

A full-stack blog application built with MongoDB, Express.js, React, and Node.js.

## Features

- User authentication (register/login)
- Create, read, update, and delete blog posts
- Category-based post filtering
- Responsive design
- JWT-based authentication

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local installation or MongoDB Atlas)
- npm or yarn

## Installation & Setup

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the backend directory with the following variables:
   ```
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/blog-mern
   JWT_SECRET=your_jwt_secret_key_here_change_this_in_production
   ```

4. Start the backend server:
   ```bash
   # For development (with nodemon)
   npm run dev
   
   # For production
   npm start
   ```

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the frontend development server:
   ```bash
   npm start
   ```

## Usage

1. Make sure MongoDB is running on your system
2. Start the backend server (runs on http://localhost:5000)
3. Start the frontend development server (runs on http://localhost:3000)
4. Open your browser and navigate to http://localhost:3000

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user

### Posts
- `GET /api/posts` - Get all posts
- `GET /api/posts/:category` - Get posts by category
- `POST /api/posts` - Create a new post (requires authentication)
- `PUT /api/posts/:id` - Update a post (requires authentication)
- `DELETE /api/posts/:id` - Delete a post (requires authentication)

## Project Structure

```
blog-mern/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── postController.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── models/
│   │   ├── user.js
│   │   └── post.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── postRoutes.js
│   ├── server.js
│   └── package.json
└── frontend/
    ├── public/
    ├── src/
    │   ├── components/
    │   ├── utils/
    │   ├── App.js
    │   └── index.js
    └── package.json
```

## Technologies Used

- **Backend**: Node.js, Express.js, MongoDB, Mongoose, JWT, bcryptjs
- **Frontend**: React, React Router, Axios
- **Database**: MongoDB








