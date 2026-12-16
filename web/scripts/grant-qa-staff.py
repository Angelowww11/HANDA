"""Change the staff claim only on a fresh, temporary HANDA browser-test account."""
import json
import re
import subprocess
import sys
import time
import urllib.request

uid = sys.argv[1] if len(sys.argv) > 1 else ''
if len(sys.argv) > 3 or (len(sys.argv) == 3 and sys.argv[2] != '--revoke'):
    raise RuntimeError('Use the temporary QA account ID and optional --revoke flag.')
revoke = len(sys.argv) == 3
if not re.fullmatch(r'[A-Za-z0-9_-]{10,128}', uid):
    raise RuntimeError('Provide the temporary QA account ID.')
command = ['npx.cmd', '--offline', '--yes', '--package=node@24', '--package=firebase-tools', '--', 'firebase']
subprocess.run(command + ['projects:list', '--json'], capture_output=True, text=True, check=True)
result = subprocess.run(command + ['login:list', '--json'], capture_output=True, text=True, check=True)
token = json.loads(result.stdout)['result'][0]['tokens']['access_token']


def call(action, body):
    request = urllib.request.Request(
        f'https://identitytoolkit.googleapis.com/v1/projects/handa-bd618/accounts:{action}',
        data=json.dumps(body).encode(), method='POST',
        headers={'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json'})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


users = call('lookup', {'localId': [uid]}).get('users', [])
if len(users) != 1 or not re.fullmatch(r'handa-qa-[0-9a-f-]{36}@example\.com', users[0].get('email', '')):
    raise RuntimeError('This helper accepts only temporary HANDA QA accounts.')
if time.time() - int(users[0].get('createdAt', '0')) / 1000 > 3600:
    raise RuntimeError('This helper accepts only QA accounts created during the last hour.')
call('update', {'localId': uid, 'emailVerified': True, 'customAttributes': json.dumps({'staff': not revoke})})
print('The temporary QA staff claim is removed.' if revoke else 'The temporary QA staff claim is ready.')
