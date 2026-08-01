function ShootingStar({ style }) {
  return (
    <div className="absolute pointer-events-none overflow-hidden" style={style}>
      <div
        style={{
          width: "60px",
          height: "2px",
          background: "linear-gradient(90deg, rgba(251,191,36,0.9), transparent)",
          borderRadius: "999px",
          animation: "shoot 4s linear infinite",
        }}
      />
    </div>
  );
}

export default ShootingStar;