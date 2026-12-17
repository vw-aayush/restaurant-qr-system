import { RefreshCw } from "lucide-react";
import "./css/PageLoader.css";

// Analytics jevu j common loader
function PageLoader({ text = "Loading..." }) {
    return (
        <div className="page-loader" role="status">
            <RefreshCw className="page-loader-icon" size={28} />
            <p>{text}</p>
        </div>
    );
}

export default PageLoader;
