# 🔄 SkillSwap

**SkillSwap** is a modern, proximity-based mobile application designed to facilitate the exchange of skills and knowledge within local communities. Built with **React Native**, **Expo**, and **Firebase**, it provides a seamless platform for users to discover, connect, and barter their expertise without the need for monetary transactions.

---
## ✨Video Introduction

https://github.com/user-attachments/assets/78780ac4-5d39-4501-82e6-1f7434726691

---

## ✨ Key Features

-   📍 **Proximity-based Discovery**: Leverage location services to find skilled individuals in your immediate vicinity.
-   🤝 **Skill Bartering System**: A robust logic for proposing, negotiating, and accepting skill exchanges.
-   💬 **Real-time Chat**: Integrated messaging system for coordination and building trust between users.
-   🔔 **Smart Notifications**: Instant push notifications for new barter requests, messages, and status updates.
-   👤 **Rich Profiles**: Showcase your skills, view your history, and manage your reputation within the community.
-   🌓 **Dark Mode Support**: Fully responsive and beautiful UI that respects system-wide theme preferences.

---

## 🛠 Tech Stack

-   **Frontend**: [React Native](https://reactnative.dev/) with [Expo](https://expo.dev/)
-   **Language**: [TypeScript](https://www.typescriptlang.org/)
-   **Styling**: [NativeWind](https://www.nativewind.dev/)
-   **State Management**: [Zustand](https://github.com/pmndrs/zustand)
-   **Backend & Infrastructure**:
    -   [Firebase Authentication](https://firebase.google.com/docs/auth)
    -   [Cloud Firestore](https://firebase.google.com/docs/firestore) (Real-time Database)
-   **Navigation**: [React Navigation](https://reactnavigation.org/)

---

## 📂 Folder Structure

```text
skillswap/
├── assets/             # Images, fonts, and splash screens
├── src/
│   ├── app/            # Navigation and high-level routing
│   ├── components/     # Shared UI components
│   ├── constants/      # App-wide constants (types, colors)
│   ├── core/           # Hooks, base types, and shared logic
│   ├── features/       # Feature-based modules (Auth, Chat, Skills, etc.)
│   ├── services/       # Firebase and Native API integrations
│   └── utils/          # Helper functions and formatting
├── tailwind.config.js  # Styling configuration
├── app.json            # Expo configuration
└── package.json        # Dependencies and scripts
```

---

## 🚀 Getting Started

### Prerequisites

-   [Node.js](https://nodejs.org/) (LTS)
-   [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)
-   [Expo Go](https://expo.dev/client) app on your mobile device (to test on physical hardware)

### Installation

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/your-username/skillswap.git
    cd skillswap
    ```

2.  **Install dependencies**:
    ```bash
    npm install
    ```

3.  **Start the development server**:
    ```bash
    npm start
    ```

4.  **Open the app**:
    - Scan the QR code with your camera (iOS) or Expo Go app (Android).
    - Press `i` for iOS simulator or `a` for Android emulator.
