const publicProfile = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone || '',
  createdAt: user.createdAt,
});

export const getProfile = (req, res) => res.json(publicProfile(req.user));

export const updateProfile = async (req, res) => {
  req.user.name = req.body.name;
  if (req.body.phone !== undefined) req.user.phone = req.body.phone;
  await req.user.save();
  res.json(publicProfile(req.user));
};