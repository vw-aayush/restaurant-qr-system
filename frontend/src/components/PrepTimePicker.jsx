import { PREP_TIME_OPTIONS } from "../utils/orders";
import "./css/Shared.css";

// Chip selector for "how many minutes will this take?"
function PrepTimePicker({ value, onChange, compact = false }) {
    const isPreset = PREP_TIME_OPTIONS.includes(Number(value));

    return (
        <div className={`prep-picker ${compact ? "compact" : ""}`}>
            <div className="prep-chips">
                {PREP_TIME_OPTIONS.map((mins) => (
                    <button
                        key={mins}
                        type="button"
                        className={Number(value) === mins ? "chip selected" : "chip"}
                        onClick={() => onChange(mins)}
                    >
                        {mins}m
                    </button>
                ))}
            </div>
            {!compact && (
                <label className="prep-custom">
                    <span>Custom</span>
                    <input
                        type="number"
                        min="1"
                        max="180"
                        value={isPreset ? "" : value}
                        placeholder="min"
                        onChange={(e) => {
                            const n = Number(e.target.value);
                            if (n >= 1 && n <= 180) onChange(n);
                        }}
                    />
                </label>
            )}
        </div>
    );
}

export default PrepTimePicker;
