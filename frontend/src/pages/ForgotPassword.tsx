import { Link, useNavigate } from 'react-router-dom';
import '../styles/ForgotPassword.css';
import { useState } from 'react';
import axios from 'axios';

function ForgotPassword(){

    const [email, setEmail] = useState('');
    const [emailError, setEmailError] = useState('');
    const [emailMessage, setEmailMessage] = useState('');
    const [showContinue, setShowContinue] = useState(false);

    const navigate = useNavigate();
    const API_URL = import.meta.env.VITE_API_URL;

    const handleForgotPassword = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        setEmailError('');
        setEmailMessage('');

        try{
            const res = await axios.post(`${API_URL}/auth/forgot-password`, {email});

            setEmailMessage(res.data.message);

            setShowContinue(true);
        }
        catch(err: any){
            console.error('Forgot password failed: ', err);

            setEmailError(err.response?.data?.message || 'Something went wrong. Please try again');
        }
    }

    return(
        <div className='forgot-password-page'>
            <div className='forgot-password-container'>
                <div className='forgot-password-header'>
                    <h1>Forgot Password</h1>
                    <p>Enter your email address to reset your password</p>

                    {emailError && (<p className='error-message'>{emailError}</p>)}
                    {emailMessage && (<p className='success-message'>{emailMessage}</p>)}
                </div>

            <form className='email-form' onSubmit={handleForgotPassword}>
                <label htmlFor='email-input'>Email</label>
                <input
                    id='email-input'
                    type='email'
                    placeholder='Enter email'
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                ></input>

                <button type='submit' className='btn'>Send verification code</button>
            </form>

            {showContinue && (
                <button className='btn' onClick={() => navigate('/verification', {
                    state: {email}
                })}>
                    Continue to verification
                </button>
            )}

            <Link to='/' className="btn">Back to Login</Link>
            </div>
        </div>
    );
}

export default ForgotPassword;