import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const HASH_ROUNDS = 12;

export function createAuthService({
  db,
  getSecret = () => process.env.JWT_SECRET,
  getExpiresIn = () => process.env.JWT_EXPIRES_IN || '1d',
  hash = (password) => bcrypt.hash(password, HASH_ROUNDS),
  compare = (password, passwordHash) => bcrypt.compare(password, passwordHash)
}) {
  function createSession(user) {
    const secret = getSecret();
    if (typeof secret !== 'string' || secret.length < 32) {
      const error = new Error('Authentication is not configured');
      error.statusCode = 500;
      throw error;
    }

    return {
      accessToken: jwt.sign({}, secret, {
        algorithm: 'HS256',
        subject: user.id,
        expiresIn: getExpiresIn()
      }),
      user: { id: user.id, name: user.name, email: user.email }
    };
  }

  async function register({ name, email, password }) {
    const passwordHash = await hash(password);
    let user;
    try {
      user = await db.user.create({
        data: { name, email, passwordHash },
        select: { id: true, name: true, email: true }
      });
    } catch (error) {
      if (error.code === 'P2002') {
        const conflict = new Error('An account with this email already exists');
        conflict.statusCode = 409;
        throw conflict;
      }
      throw error;
    }

    return createSession(user);
  }

  async function login({ email, password }) {
    const user = await db.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, passwordHash: true, isActive: true }
    });
    const passwordMatches = user ? await compare(password, user.passwordHash) : false;
    if (!user || !user.isActive || !passwordMatches) {
      const error = new Error('Invalid email or password');
      error.statusCode = 401;
      throw error;
    }

    return createSession(user);
  }

  return { register, login };
}
