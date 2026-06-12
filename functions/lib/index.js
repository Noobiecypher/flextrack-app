"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendWelcomeEmail = void 0;
const functions = __importStar(require("firebase-functions/v1"));
const resend_1 = require("resend");
// Initialize Resend with your API key
const resend = new resend_1.Resend("re_YOUR_API_KEY_HERE");
exports.sendWelcomeEmail = functions.auth.user().onCreate(async (user) => {
    const email = user.email;
    const displayName = user.displayName || "Athlete";
    // Safety check: ensure the user actually has an email attached
    if (!email) {
        console.log("No email found for new user. Skipping.");
        return;
    }
    try {
        const data = await resend.emails.send({
            from: "Workout Tracker <onboarding@yourdomain.com>", // You will update this later
            to: email,
            subject: "Welcome to the Sandbox! 🏋️‍♂️",
            html: `
        <h1>Welcome aboard, ${displayName}!</h1>
        <p>Your account has been successfully created. We are thrilled to have you here.</p>
        <p>Let's go crush some personal records.</p>
      `,
        });
        console.log(`Welcome email successfully sent to: ${email}`, data);
    }
    catch (error) {
        console.error("Failed to send welcome email:", error);
    }
});
//# sourceMappingURL=index.js.map