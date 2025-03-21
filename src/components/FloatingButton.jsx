const FloatingButton = ({ toggleSidebar }) => {
  return (
    <button className="fixed top-4 right-4 btn btn-primary shadow-lg z-50" onClick={toggleSidebar}>
      ☰ Menu
    </button>
  );
};

export default FloatingButton;
