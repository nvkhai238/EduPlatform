import { useState } from "react";
import { Link } from "react-router-dom";
import logoImg from "../../assets/logo_tran.png";

export default function Index() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="login-page">
      {/* Decorative background elements */}
      <img src="https://api.builder.io/api/v1/image/assets/TEMP/db8bfcedbe869711f9de3ea8efd60894d00ff1cc?width=290" className="deco deco-top-center" alt="" aria-hidden="true" />
      <img src="https://api.builder.io/api/v1/image/assets/TEMP/2885e86fea164444372a04ba4ef01a015367e79a?width=951" className="deco deco-bottom-left" alt="" aria-hidden="true" />
      <img src="https://api.builder.io/api/v1/image/assets/TEMP/3cf0c23d961e0631bbc0e91a63875f29e17545dd?width=1029" className="deco deco-bottom-right" alt="" aria-hidden="true" />

      {/* Inner container */}
      <div className="login-inner">
        {/* Inner decorative elements */}
        <img src="https://api.builder.io/api/v1/image/assets/TEMP/b234dfbb9c93227411ba616525fb8c00c722893c?width=290" className="deco-inner deco-inner-top" alt="" aria-hidden="true" />
        <img src="https://api.builder.io/api/v1/image/assets/TEMP/7a4625fb56187a8fc3d36bce68965531ea311c5f?width=951" className="deco-inner deco-inner-right" alt="" aria-hidden="true" />
        <img src="https://api.builder.io/api/v1/image/assets/TEMP/91ba2d86d692968bc19be8e30787a67025d46dec?width=951" className="deco-inner deco-inner-left-bottom" alt="" aria-hidden="true" />
        <img src="https://api.builder.io/api/v1/image/assets/TEMP/19fa00494b0cdd18e21350cf9ebfa9875dde334c?width=1029" className="deco-inner deco-inner-right-bottom" alt="" aria-hidden="true" />
        <img src="https://api.builder.io/api/v1/image/assets/TEMP/2d00023542aab710ee63273deb965655362dcdc4?width=348" className="deco-inner deco-inner-left-mid" alt="" aria-hidden="true" />
        <img src="https://api.builder.io/api/v1/image/assets/TEMP/bb4e0240fb846a9e9247d55c988fd3cf1b85c258?width=325" className="deco-inner deco-inner-left-bottom2" alt="" aria-hidden="true" />
        <img src="https://api.builder.io/api/v1/image/assets/TEMP/77a78184c12b4262af49c9447828ca26bd22d13c?width=526" className="deco-inner deco-inner-left-bottom3" alt="" aria-hidden="true" />
        <img src="https://api.builder.io/api/v1/image/assets/TEMP/2c4513726d8e36b07891ecf05106b20c69a87267?width=251" className="deco-inner deco-inner-right-mid" alt="" aria-hidden="true" />
        <img src="https://api.builder.io/api/v1/image/assets/TEMP/28d6b30a787ddb0a51e83decae929d40a682aac7?width=251" className="deco-inner deco-inner-right-mid2" alt="" aria-hidden="true" />
        <img src="https://api.builder.io/api/v1/image/assets/TEMP/11abf303f679bc1f31e9421fd0d1e3e8b72e8a66?width=222" className="deco-inner deco-inner-left-mid2" alt="" aria-hidden="true" />

        {/* Login Card */}
        <div className="login-card">
          {/* Logo */}
          <div className="login-logo flex flex-col items-center -mt-4 -mb-12 relative z-10">
            <img src={logoImg} alt="Logo" className="h-40 w-auto object-contain" />
          </div>

          {/* Form */}
          <div className="login-form-wrapper">
            <h1 className="login-title">Login</h1>

            <div className="login-fields">
              {/* Email */}
              <div className="field-group">
                <label className="field-label" htmlFor="email">
                  Email
                </label>
                <input id="email" type="email" placeholder="username@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} className="field-input" />
              </div>

              {/* Password */}
              <div className="field-group">
                <label className="field-label" htmlFor="password">
                  Password
                </label>
                <div className="password-wrapper">
                  <input id="password" type={showPassword ? "text" : "password"} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="field-input password-input" />
                  <button type="button" className="eye-btn" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M7.96515 6.45055C8.05596 6.20788 8.10203 5.95076 8.10112 5.69166C8.10112 5.11637 7.87258 4.56463 7.46578 4.15784C7.05899 3.75104 6.50726 3.52251 5.93196 3.52251C5.67605 3.52281 5.42226 3.56885 5.18256 3.65847L5.69164 4.18337C5.76903 4.17099 5.84726 4.16465 5.92563 4.1644C6.33241 4.16355 6.723 4.32368 7.01211 4.60983C7.30122 4.89598 7.46537 5.2849 7.46871 5.69166C7.46845 5.77003 7.4621 5.84827 7.44974 5.92565L7.96515 6.45055Z" fill="#C7D2D6" />
                      <path d="M10.8426 5.54305C9.77702 3.5731 7.90826 2.38101 5.84029 2.38101C5.27724 2.38233 4.71797 2.47305 4.18338 2.64979L4.69247 3.16204C5.06744 3.06513 5.453 3.01521 5.84029 3.01342C7.62051 3.01342 9.23948 4.0063 10.2039 5.67902C9.85012 6.2996 9.38112 6.84694 8.82209 7.29166L9.2711 7.74067C9.91807 7.21872 10.4554 6.57393 10.8521 5.84344L10.9343 5.69167L10.8426 5.54305Z" fill="#C7D2D6" />
                      <path
                        d="M1.53991 1.82765L2.95018 3.23792C2.05878 3.81186 1.33024 4.60574 0.834776 5.54304L0.752563 5.69166L0.834776 5.84344C1.90038 7.81339 3.76915 9.00547 5.83712 9.00547C6.64428 9.00531 7.44095 8.82263 8.16754 8.47109L9.74856 10.0521L10.3019 9.5778L2.08062 1.35651L1.53991 1.82765ZM4.6229 4.91064L6.72565 7.01339C6.48806 7.16045 6.21455 7.23922 5.93514 7.24106C5.73212 7.24106 5.5311 7.20092 5.34364 7.12294C5.15619 7.04496 4.98601 6.93068 4.84289 6.78668C4.69977 6.64268 4.58654 6.4718 4.50971 6.28387C4.43289 6.09594 4.39398 5.89468 4.39523 5.69166C4.39879 5.41547 4.4775 5.14547 4.6229 4.91064ZM4.1644 4.45214C3.86857 4.86934 3.72991 5.37776 3.77298 5.88738C3.81604 6.39701 4.03805 6.87495 4.39969 7.2366C4.76133 7.59824 5.23928 7.82024 5.7489 7.86331C6.25852 7.90637 6.76695 7.76771 7.18415 7.47189L7.69007 7.97781C7.10439 8.22816 6.47406 8.35724 5.83712 8.35725C4.05689 8.35725 2.43793 7.36438 1.47351 5.69166C1.93634 4.87213 2.6029 4.18596 3.40867 3.69958L4.1644 4.45214Z"
                        fill="#C7D2D6"
                      />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Forgot Password */}
              <a href="#" className="forgot-password">
                Forgot Password?
              </a>
            </div>

            {/* Sign In Button */}
            <button type="button" className="signin-btn">
              Sign in
            </button>

            {/* Or continue with */}
            <p className="or-divider">or continue with</p>

            {/* Social Buttons */}
            <div className="social-buttons">
              <button type="button" className="social-btn" aria-label="Continue with Google">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <g clipPath="url(#clip0_google)">
                    <path
                      d="M16.9087 6.86531H16.221V6.82988H8.53735V10.2448H13.3622C12.6583 12.2327 10.7669 13.6598 8.53735 13.6598C5.7085 13.6598 3.41494 11.3662 3.41494 8.53735C3.41494 5.7085 5.7085 3.41494 8.53735 3.41494C9.84314 3.41494 11.0311 3.90755 11.9356 4.71219L14.3504 2.2974C12.8257 0.876359 10.7861 0 8.53735 0C3.8226 0 0 3.8226 0 8.53735C0 13.2521 3.8226 17.0747 8.53735 17.0747C13.2521 17.0747 17.0747 13.2521 17.0747 8.53735C17.0747 7.96492 17.0158 7.40615 16.9087 6.86531Z"
                      fill="#FFC107"
                    />
                    <path d="M0.98378 4.56364L3.78873 6.62072C4.5477 4.74165 6.38579 3.41494 8.53678 3.41494C9.84256 3.41494 11.0305 3.90755 11.9351 4.71219L14.3499 2.2974C12.8251 0.876359 10.7855 0 8.53678 0C5.25758 0 2.41379 1.85132 0.98378 4.56364Z" fill="#FF3D00" />
                    <path d="M8.53748 17.075C10.7427 17.075 12.7464 16.2311 14.2613 14.8587L11.619 12.6228C10.7331 13.2965 9.65052 13.6609 8.53748 13.66C6.31692 13.66 4.43144 12.2441 3.72113 10.2682L0.937103 12.4132C2.35004 15.178 5.21944 17.075 8.53748 17.075Z" fill="#4CAF50" />
                    <path d="M16.9086 6.86533H16.221V6.8299H8.53734V10.2448H13.3622C13.0255 11.191 12.419 12.0177 11.6176 12.6229L11.6189 12.6221L14.2612 14.858C14.0742 15.0279 17.0747 12.806 17.0747 8.53737C17.0747 7.96494 17.0158 7.40617 16.9086 6.86533Z" fill="#1976D2" />
                  </g>
                  <defs>
                    <clipPath id="clip0_google">
                      <rect width="17.075" height="17.075" rx="8.5375" fill="white" />
                    </clipPath>
                  </defs>
                </svg>
              </button>

              <button type="button" className="social-btn" aria-label="Continue with GitHub">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <g clipPath="url(#clip0_github)">
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M8.5375 0C3.82053 0 0 3.82053 0 8.5375C0 12.3153 2.44386 15.5062 5.83752 16.6375C6.26439 16.7122 6.42447 16.456 6.42447 16.2319C6.42447 16.0292 6.4138 15.3568 6.4138 14.6418C4.26875 15.0367 3.71381 14.1189 3.54306 13.6387C3.44702 13.3932 3.03081 12.6355 2.66797 12.4327C2.36916 12.2727 1.94228 11.8778 2.6573 11.8671C3.32963 11.8565 3.80986 12.4861 3.96994 12.7422C4.73831 14.0335 5.96558 13.6707 6.45648 13.4466C6.53119 12.8916 6.7553 12.5181 7.00075 12.3047C5.10116 12.0912 3.11619 11.3549 3.11619 8.08928C3.11619 7.16083 3.44702 6.39245 3.99128 5.79483C3.90591 5.58139 3.60709 4.7063 4.07666 3.53239C4.07666 3.53239 4.79167 3.30828 6.42447 4.40748C7.10747 4.21539 7.83316 4.11934 8.55884 4.11934C9.28453 4.11934 10.0102 4.21539 10.6932 4.40748C12.326 3.29761 13.041 3.53239 13.041 3.53239C13.5106 4.7063 13.2118 5.58139 13.1264 5.79483C13.6707 6.39245 14.0015 7.15016 14.0015 8.08928C14.0015 11.3655 12.0059 12.0912 10.1063 12.3047C10.4158 12.5715 10.6825 13.0837 10.6825 13.8841C10.6825 15.026 10.6719 15.9438 10.6719 16.2319C10.6719 16.456 10.832 16.7228 11.2588 16.6375C12.9536 16.0652 14.4264 14.976 15.4697 13.5229C16.5131 12.0699 17.0745 10.3263 17.075 8.5375C17.075 3.82053 13.2545 0 8.5375 0Z"
                      fill="black"
                    />
                  </g>
                  <defs>
                    <clipPath id="clip0_github">
                      <rect width="17.075" height="17.075" rx="8.5375" fill="white" />
                    </clipPath>
                  </defs>
                </svg>
              </button>

              <button type="button" className="social-btn" aria-label="Continue with Facebook">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <g clipPath="url(#clip0_facebook)">
                    <path
                      d="M17.075 8.58979C17.075 3.84508 13.2523 -0.00106812 8.5375 -0.00106812C3.82053 -9.27597e-07 -0.00213623 3.84508 -0.00213623 8.59086C-0.00213623 12.8778 3.12045 16.4315 7.20138 17.0761V11.0731H5.03499V8.59086H7.20351V6.6966C7.20351 4.54408 8.4788 3.35524 10.4286 3.35524C11.3634 3.35524 12.3399 3.52279 12.3399 3.52279V5.63582H11.2631C10.2034 5.63582 9.87255 6.29854 9.87255 6.97834V8.58979H12.2396L11.8618 11.0721H9.87148V17.075C13.9524 16.4304 17.075 12.8767 17.075 8.58979Z"
                      fill="#059BE5"
                    />
                  </g>
                  <defs>
                    <clipPath id="clip0_facebook">
                      <rect width="17.075" height="17.075" rx="8.5375" fill="white" />
                    </clipPath>
                  </defs>
                </svg>
              </button>
            </div>

            {/* Register link */}
            <p className="register-text">
              Don't have an account yet?{" "}
              <Link to="/register" className="register-link">
                Register for free
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
