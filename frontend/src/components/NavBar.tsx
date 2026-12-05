import { Link, useNavigate } from 'react-router-dom';
import '../styles/NavBar.css';

function NavBar(){

    const navigate = useNavigate();

    const handleLogout = () => {
        sessionStorage.removeItem('accessToken');
        sessionStorage.removeItem('user');

        navigate('/');
    }

    return(
        <nav className='nav-bar'>
            <h1>Foodland</h1>

            <ul className='nav-bar-list'>
                <li><Link to='/dashboard' className='nav-bar-btn'>Home</Link></li>
                <li><Link to='/bills' className='nav-bar-btn'>Bills</Link></li>
                <li><Link to='/wallet' className='nav-bar-btn'>Wallet</Link></li>
                <li><Link to='/settings' className='nav-bar-btn'>Settings</Link></li>
            </ul>

            <button type='button' onClick={handleLogout} className='nav-bar-btn'>Log Out</button>
        </nav>
    );
}

export default NavBar;