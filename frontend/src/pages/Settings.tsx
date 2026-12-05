import NavBar from '../components/NavBar';
import '../styles/Settings.css';

function Settings(){

    return(
        <div className='settings-page'>

            <NavBar/>
            
            <div className='settings-content'>
                <h1>Settings</h1>
            </div>
        </div>
    )
}

export default Settings;