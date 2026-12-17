import StarField from "./StarField";
import ShootingStar from "./ShootingStar";
import FloatingBooks from "./FloatingBooks";

function SpaceBackground({ children, decorations = true, starCount = 50 }) {
  return (
    <div className="min-h-screen relative text-white">
      <StarField count={starCount} />
      {decorations && (
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <ShootingStar style={{ top: "18%", left: "5%", opacity: 0.35 }} />
          <ShootingStar
            style={{ top: "62%", right: "8%", opacity: 0.25, animationDelay: "2s" }}
          />
          <FloatingBooks style={{ top: "12%", left: "4%", opacity: 0.22 }} delay={0.5} scale={0.8} />
          <FloatingBooks style={{ top: "20%", right: "5%", opacity: 0.2 }} delay={1.8} scale={0.7} />
          <FloatingBooks style={{ bottom: "12%", right: "7%", opacity: 0.18 }} delay={2.6} scale={0.65} />
        </div>
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export default SpaceBackground;
