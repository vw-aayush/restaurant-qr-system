import { ChartNoAxesCombined, Settings } from "lucide-react";

function ComingSoon({ title, subtitle, icon = "analytics" }) {
    const Icon = icon === "settings" ? Settings : ChartNoAxesCombined;
    return (
        <section className="coming-soon-card">
            <div className="coming-soon-icon"><Icon size={28} /></div>
            <h1>{title}</h1>
            <p>{subtitle}</p>
            <span>This section is ready for your next feature.</span>
        </section>
    );
}

export default ComingSoon;
